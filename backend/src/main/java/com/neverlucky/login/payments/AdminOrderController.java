package com.neverlucky.login.payments;

import com.neverlucky.login.config.SignedInAccount;
import com.neverlucky.login.cosmetics.AdminAccess;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import com.neverlucky.login.service.UserService;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * The owner's view of the orders: find one by its number (NL-000123 or 123), by player or by
 * status, ask the provider about it again, and see the notices that failed. With the fake
 * provider, an order can be settled by hand to try the whole path.
 */
@RestController
@RequestMapping("/api/admin/orders")
public class AdminOrderController {

    public record SimulateRequest(String status) {}

    private final AdminAccess admins;
    private final UserService users;
    private final UserRepository userRepository;
    private final ShopOrderRepository orders;
    private final PaymentEventRepository events;
    private final OrderService orderService;
    private final WebhookService webhooks;
    private final PaymentGateway gateway;

    public AdminOrderController(AdminAccess admins, UserService users, UserRepository userRepository,
                                ShopOrderRepository orders, PaymentEventRepository events, OrderService orderService,
                                WebhookService webhooks, PaymentGateway gateway) {
        this.admins = admins;
        this.users = users;
        this.userRepository = userRepository;
        this.orders = orders;
        this.events = events;
        this.orderService = orderService;
        this.webhooks = webhooks;
        this.gateway = gateway;
    }

    @GetMapping
    public List<Map<String, Object>> list(@RequestParam(required = false) String id,
                                          @RequestParam(required = false) String username,
                                          @RequestParam(required = false) String status,
                                          Authentication auth) {
        admin(auth);
        PageRequest last100 = PageRequest.of(0, 100);
        List<ShopOrder> found;
        if (id != null && !id.isBlank()) {
            found = orders.findById(parseId(id)).map(List::of).orElse(List.of());
        } else if (username != null && !username.isBlank()) {
            User user = users.findByAnyName(username.trim());
            found = user == null ? List.of() : orders.findByUserIdOrderByCreatedAtDesc(user.getId(), last100);
        } else if (status != null && !status.isBlank()) {
            found = orders.findByStatusOrderByCreatedAtDesc(ShopOrder.Status.valueOf(status.trim().toUpperCase(Locale.ROOT)), last100);
        } else {
            found = orders.findAllByOrderByCreatedAtDesc(last100);
        }
        Map<Long, String> names = new HashMap<>();
        userRepository.findAllById(found.stream().map(ShopOrder::getUserId).distinct().toList())
                .forEach(u -> names.put(u.getId(), u.getUsername()));
        return found.stream().map(o -> row(o, names.get(o.getUserId()))).toList();
    }

    @PostMapping("/{id}/check")
    public Map<String, Object> check(@PathVariable Long id, Authentication auth) {
        admin(auth);
        ShopOrder order = orderService.check(id, "checked by an admin");
        return row(order, userRepository.findById(order.getUserId()).map(User::getUsername).orElse(null));
    }

    /** Only with the fake provider: the "bank" settles the charge and sends its signed notice. */
    @PostMapping("/{id}/simulate")
    public Map<String, Object> simulate(@PathVariable Long id, @RequestBody SimulateRequest req, Authentication auth) {
        admin(auth);
        if (!(gateway.provider() instanceof FakePixProvider fake)) throw new IllegalStateException("Only with the fake provider");
        ShopOrder order = orders.findById(id).orElseThrow(() -> new NoSuchElementException("Order not found"));
        if (order.getProviderRef() == null) throw new IllegalStateException("Order has no charge");
        fake.settle(order.getProviderRef(), PixProvider.Status.valueOf(req.status().trim().toUpperCase(Locale.ROOT)));
        Map.Entry<String, String> notice = fake.notice(UUID.randomUUID().toString(), order.getProviderRef());
        WebhookService.Result result = webhooks.handle(fake.name(), Map.of(FakePixProvider.SIGNATURE_HEADER, notice.getValue()),
                Map.of(), notice.getKey());
        Map<String, Object> answer = new LinkedHashMap<>(row(orders.findById(id).orElseThrow(), null));
        answer.put("webhook", result.name());
        return answer;
    }

    /** Notices that failed or were not ours, newest first. */
    @GetMapping("/alerts")
    public List<PaymentEvent> alerts(Authentication auth) {
        admin(auth);
        return events.findByOutcomeInOrderByCreatedAtDesc(List.of(PaymentEvent.Outcome.INVALID_SIGNATURE,
                PaymentEvent.Outcome.ERROR, PaymentEvent.Outcome.UNKNOWN_ORDER), PageRequest.of(0, 50));
    }

    private static Long parseId(String text) {
        String digits = text.trim().toUpperCase(Locale.ROOT).replaceFirst("^NL-?", "");
        try {
            return Long.parseLong(digits);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Invalid order number");
        }
    }

    /** No e-mail and no Pix code here: the number is enough to talk about an order. */
    private static Map<String, Object> row(ShopOrder o, String username) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", o.getId());
        row.put("reference", o.reference());
        row.put("username", username);
        row.put("productId", o.getProductId());
        row.put("items", o.itemList());
        row.put("amountCents", o.getAmountCents());
        row.put("currency", o.getCurrency());
        row.put("status", o.getStatus().name());
        row.put("statusDetail", o.getStatusDetail());
        row.put("provider", o.getProvider());
        row.put("providerRef", o.getProviderRef());
        row.put("createdAt", o.getCreatedAt());
        row.put("paidAt", o.getPaidAt());
        row.put("refundedAt", o.getRefundedAt());
        return row;
    }

    private void admin(Authentication auth) {
        admins.require(SignedInAccount.of(auth, users::findByUsername));
    }
}
