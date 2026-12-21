package com.neverlucky.login.payments;

import com.neverlucky.login.cosmetics.CosmeticCatalog;
import com.neverlucky.login.cosmetics.CosmeticItem;
import com.neverlucky.login.cosmetics.CosmeticService;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import com.neverlucky.login.service.AccountService;
import com.neverlucky.login.service.EmailService;
import com.neverlucky.login.season.SeasonConfig;
import com.neverlucky.login.season.SeasonService;
import com.neverlucky.login.supporter.SupporterService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.text.NumberFormat;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

/**
 * Orders: made for the exact product chosen, priced from the catalog, paid by Pix. An order is
 * PAID only when the provider says so (a signed notice, or our own authenticated question), and
 * only then are its items given; a refund or chargeback takes them back. Every change is one
 * transaction with the order locked, so a notice delivered twice gives the items once.
 */
@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);

    /** How long a Pix code is valid. */
    static final Duration PIX_LIFETIME = Duration.ofMinutes(30);
    /** The checkout asks the provider at most this often about one order. */
    static final Duration CHECK_EVERY = Duration.ofSeconds(10);
    /** A charge still pending this long after it expired is given up on. */
    static final Duration EXPIRY_GRACE = Duration.ofMinutes(10);

    public record NewOrder(String productId, String currency, String idempotencyKey, String email) {}

    private final ShopOrderRepository orders;
    private final ProductCatalog products;
    private final CosmeticCatalog catalog;
    private final CosmeticService cosmetics;
    private final PaymentGateway gateway;
    private final UserRepository users;
    private final EmailService email;
    private final TransactionTemplate tx;
    private final Clock clock;
    private final SeasonService season;
    private final SupporterService supporter;

    public OrderService(ShopOrderRepository orders, ProductCatalog products, CosmeticCatalog catalog,
                        CosmeticService cosmetics, PaymentGateway gateway, UserRepository users,
                        EmailService email, TransactionTemplate tx, Clock clock,
                        SeasonService season, SupporterService supporter) {
        this.orders = orders;
        this.products = products;
        this.catalog = catalog;
        this.cosmetics = cosmetics;
        this.gateway = gateway;
        this.users = users;
        this.email = email;
        this.tx = tx;
        this.clock = clock;
        this.season = season;
        this.supporter = supporter;
    }

    // ── creating ────────────────────────────────────────────────────────────

    /**
     * The order for this product, with its Pix code. Asking again with the same idempotency key
     * gives back the same order, never a second charge; so does asking for a product that already
     * has an open order.
     */
    public ShopOrder create(User user, NewOrder req) {
        PixProvider provider = gateway.provider();
        if (!gateway.canSell()) throw new IllegalStateException("Shop closed");
        String key = req.idempotencyKey() == null ? "" : req.idempotencyKey().trim();
        if (!key.matches("[A-Za-z0-9-]{8,64}")) throw new IllegalArgumentException("Invalid idempotency key");

        Optional<ShopOrder> same = orders.findByUserIdAndIdempotencyKey(user.getId(), key);
        if (same.isPresent()) {
            if (!same.get().getProductId().equals(req.productId())) throw new IllegalStateException("Idempotency key reused");
            return same.get();
        }

        ShopProduct product = products.find(req.productId()).orElseThrow(() -> new IllegalArgumentException("Not for sale"));
        Instant now = clock.instant();
        if (!product.onSaleAt(now)) throw new IllegalArgumentException("Not for sale");
        if (!"BRL".equalsIgnoreCase(req.currency() == null ? "BRL" : req.currency())) {
            throw new IllegalArgumentException("Only Pix in reais for now");
        }
        Optional<ShopOrder> open = openOrderFor(user.getId(), product.id(), now);
        if (open.isPresent()) return open.get();
        switch (product.kind()) {
            case ITEM, SET, PACK -> {
                if (product.items().stream().allMatch(item -> cosmetics.owns(user.getId(), item))
                        || !orders.findByUserIdAndProductIdAndStatusIn(user.getId(), product.id(), List.of(ShopOrder.Status.PAID)).isEmpty()) {
                    throw new IllegalStateException("Already owned");
                }
            }
            case PASS -> {
                if (season.hasPremium(user.getId(), SeasonConfig.seasonOfProduct(product.id()))) {
                    throw new IllegalStateException("Already owned");
                }
            }
            case NICKNAME -> { } // one more change each time
            case SUPPORTER -> supporter.checkCanBuy(user.getId()); // renewing is buying again
        }
        if (product.limit() != null && sold(product) >= product.limit()) throw new IllegalStateException("Sold out");
        String receipt = AccountService.normalizeEmail(req.email() == null || req.email().isBlank() ? user.getEmail() : req.email());
        if (receipt == null) throw new IllegalArgumentException("Email required for the receipt");

        ShopOrder order = new ShopOrder();
        order.setUserId(user.getId());
        order.setProductId(product.id());
        order.setItems(String.join(",", product.items()));
        order.setCurrency("BRL");
        order.setAmountCents(product.priceBrlCents()); // from the catalog, whatever the client sent
        order.setProvider(provider.name());
        order.setStatus(ShopOrder.Status.CREATED);
        order.setIdempotencyKey(key);
        order.setReceiptEmail(receipt);
        order.setCreatedAt(now);
        order.setUpdatedAt(now);
        order.setExpiresAt(now.plus(PIX_LIFETIME));
        try {
            order = orders.saveAndFlush(order);
        } catch (DataIntegrityViolationException raced) {
            // The same key arrived twice at once: the other request made the order
            return orders.findByUserIdAndIdempotencyKey(user.getId(), key).orElseThrow(() -> raced);
        }

        PixProvider.PixCharge charge;
        try {
            charge = provider.createCharge(order, receipt, describe(product));
        } catch (RuntimeException e) {
            Long id = order.getId();
            tx.executeWithoutResult(s -> orders.findById(id).ifPresent(o -> {
                o.setStatus(ShopOrder.Status.CANCELED);
                o.setStatusDetail("provider_error");
                o.setUpdatedAt(clock.instant());
            }));
            throw new PixProvider.ProviderException("Payment provider unavailable");
        }
        Long id = order.getId();
        return tx.execute(s -> {
            ShopOrder o = orders.lockById(id).orElseThrow();
            if (o.getStatus() == ShopOrder.Status.CREATED) {
                o.setProviderRef(charge.providerRef());
                o.setPixCode(charge.code());
                o.setPixImage(charge.imageBase64());
                if (charge.expiresAt() != null) o.setExpiresAt(charge.expiresAt());
                o.setStatus(ShopOrder.Status.PENDING);
                o.setUpdatedAt(clock.instant());
            }
            return o;
        });
    }

    private Optional<ShopOrder> openOrderFor(Long userId, String productId, Instant now) {
        return orders.findByUserIdAndProductIdAndStatusIn(userId, productId, List.of(ShopOrder.Status.PENDING)).stream()
                .filter(o -> o.getExpiresAt() != null && o.getExpiresAt().isAfter(now.plusSeconds(60)))
                .findFirst();
    }

    /** Paid, plus the ones waiting for payment right now: they hold their place. */
    public long sold(ShopProduct product) {
        long paid = orders.countByProductIdAndStatus(product.id(), ShopOrder.Status.PAID);
        long waiting = orders.countByProductIdAndStatusInAndCreatedAtAfter(product.id(),
                List.of(ShopOrder.Status.CREATED, ShopOrder.Status.PENDING), clock.instant().minus(PIX_LIFETIME));
        return paid + waiting;
    }

    private String describe(ShopProduct product) {
        if (product.kind() == ShopProduct.Kind.PACK) return "NeverLucky - Pacote de Fundador (cosmeticos)";
        if (product.kind() == ShopProduct.Kind.PASS) return "NeverLucky - Passe da Temporada (cosmeticos)";
        if (product.kind() == ShopProduct.Kind.SUPPORTER) return "NeverLucky - Apoiador por 30 dias";
        if (product.kind() == ShopProduct.Kind.NICKNAME) return "NeverLucky - Troca de nickname";
        if (product.kind() == ShopProduct.Kind.SET) return "NeverLucky - Conjunto: "
                + catalog.find(product.items().get(0)).map(CosmeticItem::namePt).orElse(product.id()) + " (cosmeticos)";
        return "NeverLucky - " + catalog.find(product.id()).map(CosmeticItem::namePt).orElse(product.id()) + " (cosmetico)";
    }

    // ── reading ─────────────────────────────────────────────────────────────

    /**
     * The player's order. While it waits for payment, the provider is asked again (at most every
     * CHECK_EVERY): if a notice got lost, the order still moves.
     */
    public ShopOrder mine(User user, Long id) {
        ShopOrder order = orders.findById(id).filter(o -> o.getUserId().equals(user.getId()))
                .orElseThrow(() -> new NoSuchElementException("Order not found"));
        if (order.isOpen() && (order.getCheckedAt() == null || order.getCheckedAt().isBefore(clock.instant().minus(CHECK_EVERY)))) {
            try {
                return check(order.getId(), "checked by the player");
            } catch (PixProvider.ProviderException e) {
                return order; // the provider is slow: answer with what we know
            }
        }
        return order;
    }

    public List<ShopOrder> history(User user) {
        return orders.findByUserIdOrderByCreatedAtDesc(user.getId());
    }

    // ── settling ────────────────────────────────────────────────────────────

    /** Asks the provider about the order and applies the answer. */
    public ShopOrder check(Long orderId, String why) {
        ShopOrder order = orders.findById(orderId).orElseThrow(() -> new NoSuchElementException("Order not found"));
        PixProvider provider = gateway.provider();
        if (provider == null || !provider.name().equals(order.getProvider()) || order.getProviderRef() == null) return order;
        PixProvider.Status status = provider.fetchStatus(order.getProviderRef());
        return apply(orderId, status, why);
    }

    /**
     * The one place an order changes after its charge exists. The status comes from the provider
     * (never from the client). Paid gives the items once; refund or chargeback takes them back;
     * anything arriving late or twice changes nothing.
     */
    public ShopOrder apply(Long orderId, PixProvider.Status status, String why) {
        List<Runnable> after = new ArrayList<>();
        ShopOrder result = tx.execute(s -> {
            ShopOrder order = orders.lockById(orderId).orElseThrow(() -> new NoSuchElementException("Order not found"));
            Instant now = clock.instant();
            order.setCheckedAt(now);
            ShopOrder.Status before = order.getStatus();
            switch (status) {
                case PAID -> {
                    // Late is still paid: a Pix paid at the last second of an expired order counts
                    if (before == ShopOrder.Status.PENDING || before == ShopOrder.Status.CREATED
                            || before == ShopOrder.Status.EXPIRED || before == ShopOrder.Status.CANCELED) {
                        order.setStatus(ShopOrder.Status.PAID);
                        order.setStatusDetail(null);
                        order.setPaidAt(now);
                        for (String item : order.itemList()) {
                            cosmetics.grant(order.getUserId(), item, new CosmeticService.Cause(
                                    CosmeticService.Source.PURCHASE, null, order.getId(), "order " + order.reference() + " paid"));
                        }
                        Long buyer = order.getUserId();
                        switch (ProductCatalog.kindOf(order.getProductId())) {
                            case PASS -> {
                                String seasonId = SeasonConfig.seasonOfProduct(order.getProductId());
                                season.markPremium(buyer, seasonId, order.getId());
                                // The levels already reached give their paid rewards once the order is saved
                                after.add(() -> season.syncSeason(buyer, seasonId));
                            }
                            case SUPPORTER -> supporter.onPaid(buyer, order.getId());
                            default -> { }
                        }
                        ShopOrder paid = order;
                        after.add(() -> sendReceipt(paid));
                    }
                }
                case REFUNDED, CHARGED_BACK -> {
                    if (before == ShopOrder.Status.PAID) {
                        String detail = status == PixProvider.Status.REFUNDED ? "refund" : "chargeback";
                        order.setStatus(ShopOrder.Status.REFUNDED);
                        order.setStatusDetail(detail);
                        order.setRefundedAt(now);
                        for (String item : order.itemList()) {
                            if (keptByAnother(order, item)) continue;
                            cosmetics.revoke(order.getUserId(), item, new CosmeticService.Cause(
                                    CosmeticService.Source.PURCHASE, null, order.getId(), "order " + order.reference() + " " + detail));
                        }
                        switch (ProductCatalog.kindOf(order.getProductId())) {
                            case PASS -> season.dropPremium(order.getUserId(),
                                    SeasonConfig.seasonOfProduct(order.getProductId()), order.getId());
                            case SUPPORTER -> supporter.onRefunded(order.getUserId(), order.getId(), detail);
                            default -> { }
                        }
                    }
                }
                case EXPIRED, CANCELED -> {
                    if (order.isOpen()) {
                        order.setStatus(status == PixProvider.Status.EXPIRED ? ShopOrder.Status.EXPIRED : ShopOrder.Status.CANCELED);
                    }
                }
                case PENDING, UNKNOWN -> {
                    // Still waiting; past its time and its grace, it is over
                    if (order.isOpen() && order.getExpiresAt() != null && now.isAfter(order.getExpiresAt().plus(EXPIRY_GRACE))) {
                        order.setStatus(ShopOrder.Status.EXPIRED);
                    }
                }
            }
            if (order.getStatus() != before) {
                order.setUpdatedAt(now);
                log.info("Order {}: {} -> {} ({})", order.reference(), before, order.getStatus(), why);
            }
            return order;
        });
        after.forEach(Runnable::run);
        return result;
    }

    /**
     * Whether the player has this item for another reason than the order refunded: another order
     * still paid gives it too (a set and one of its items alone), or it was given without any order (an
     * admin, a prize) before this one was paid.
     */
    private boolean keptByAnother(ShopOrder refunded, String item) {
        boolean paidElsewhere = orders.findByUserIdOrderByCreatedAtDesc(refunded.getUserId()).stream()
                .anyMatch(o -> !o.getId().equals(refunded.getId()) && o.getStatus() == ShopOrder.Status.PAID && o.itemList().contains(item));
        if (paidElsewhere) return true;
        return cosmetics.history(refunded.getUserId()).stream()
                .filter(entry -> item.equals(entry.getItemId()) && "GRANT".equals(entry.getAction()))
                .findFirst()
                .map(last -> last.getOrderId() == null).orElse(false);
    }

    /** Every few minutes: orders past their time are asked about once more and closed. */
    @Scheduled(initialDelayString = "PT2M", fixedDelayString = "PT5M")
    public void closeExpired() {
        if (gateway.provider() == null) return;
        Instant limit = clock.instant().minus(Duration.ofMinutes(1));
        for (ShopOrder order : orders.findByStatusInAndExpiresAtBefore(
                List.of(ShopOrder.Status.CREATED, ShopOrder.Status.PENDING), limit, PageRequest.of(0, 50))) {
            try {
                if (order.getProviderRef() == null) apply(order.getId(), PixProvider.Status.EXPIRED, "never got a charge");
                else check(order.getId(), "expiry sweep");
            } catch (RuntimeException e) {
                log.warn("Could not close order {}: {}", order.reference(), e.getClass().getSimpleName());
            }
        }
    }

    // ── founders ────────────────────────────────────────────────────────────

    /** The names in the credits: who paid for the founder pack and kept it, in order. */
    public List<String> founders() {
        List<Long> ids = orders.findByProductIdAndStatusOrderByPaidAt(ProductCatalog.FOUNDER_PACK, ShopOrder.Status.PAID).stream()
                .map(ShopOrder::getUserId).distinct().toList();
        Map<Long, User> byId = new HashMap<>();
        users.findAllById(ids).forEach(user -> byId.put(user.getId(), user));
        return ids.stream().map(byId::get).filter(user -> user != null && !user.isDeleted()).map(User::getPublicName).toList();
    }

    // ── receipt ─────────────────────────────────────────────────────────────

    private void sendReceipt(ShopOrder order) {
        if (order.getReceiptEmail() == null) return;
        NumberFormat money = NumberFormat.getCurrencyInstance(new Locale("pt", "BR"));
        StringBuilder text = new StringBuilder()
                .append("Pagamento confirmado. Obrigado por apoiar o NeverLucky!\n\n")
                .append("Pedido: ").append(order.reference()).append('\n')
                .append("Valor: ").append(money.format(order.getAmountCents() / 100.0)).append(" (Pix)\n")
                .append("Itens (só aparência, não mudam nada na partida):\n");
        switch (ProductCatalog.kindOf(order.getProductId())) {
            case PASS -> text.append("  - Trilha paga do Passe da Temporada: os cosméticos dos níveis já alcançados")
                    .append(" chegam agora, e os próximos conforme você joga\n");
            case SUPPORTER -> text.append("  - Apoiador por 30 dias: selo, item do mês, nome nos créditos e sem anúncios\n");
            case NICKNAME -> text.append("  - Uma troca de nickname, para usar na Loja quando quiser\n");
            default -> { }
        }
        for (String item : order.itemList()) {
            text.append("  - ").append(catalog.find(item).map(CosmeticItem::namePt).orElse(item)).append('\n');
        }
        if (!order.itemList().isEmpty()) text.append("\nPara usar: Loja > Minha coleção > Equipar.\n");
        text.append("\n").append("Precisa de ajuda? Fale com o suporte indicado no site e informe o número do pedido.\n");
        email.sendLater(order.getReceiptEmail(), "NeverLucky - recibo do pedido " + order.reference(), text.toString());
    }
}
