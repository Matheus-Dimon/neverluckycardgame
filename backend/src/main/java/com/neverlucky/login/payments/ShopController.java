package com.neverlucky.login.payments;

import com.neverlucky.login.config.SignedInAccount;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.Clock;
import java.time.Instant;
import java.util.*;

/**
 * Buying: the products, the founders, and the player's orders. The client says only which product
 * and its idempotency key; the price, the items and whether it was paid are the server's.
 */
@RestController
@RequestMapping("/api/shop")
public class ShopController {

    /** Any price or amount the client adds is ignored. */
    public record OrderRequest(String productId, String currency, String idempotencyKey, String email) {}

    private final ProductCatalog products;
    private final OrderService orders;
    private final PaymentGateway gateway;
    private final UserService users;
    private final Clock clock;

    public ShopController(ProductCatalog products, OrderService orders, PaymentGateway gateway, UserService users, Clock clock) {
        this.products = products;
        this.orders = orders;
        this.gateway = gateway;
        this.users = users;
        this.clock = clock;
    }

    /** What is for sale now. For a pack: its window, how many founders there are, and its real limit. */
    @GetMapping("/products")
    public Map<String, Object> products() {
        Instant now = clock.instant();
        List<Map<String, Object>> list = new ArrayList<>();
        for (ShopProduct p : products.all()) {
            Map<String, Object> entry = new LinkedHashMap<>();
            entry.put("id", p.id());
            entry.put("kind", p.kind().name());
            entry.put("items", p.items());
            entry.put("priceBrlCents", p.priceBrlCents());
            entry.put("priceUsdCents", p.priceUsdCents());
            entry.put("onSale", p.onSaleAt(now));
            entry.put("saleStart", p.saleStart());
            entry.put("saleEnd", p.saleEnd());
            if (p.kind() == ShopProduct.Kind.PACK) {
                entry.put("limit", p.limit());
                entry.put("remaining", p.limit() == null ? null : Math.max(0, p.limit() - orders.sold(p)));
            }
            list.add(entry);
        }
        return Map.of("purchasesEnabled", gateway.canSell(), "test", gateway.isTest(), "products", list);
    }

    /** The names in the credits of the founder pack, and how many there are. */
    @GetMapping("/founders")
    public Map<String, Object> founders() {
        List<String> names = orders.founders();
        return Map.of("count", names.size(), "names", names);
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderView create(@RequestBody OrderRequest req, Authentication auth) {
        ShopOrder order = orders.create(current(auth), new OrderService.NewOrder(req.productId(), req.currency(), req.idempotencyKey(), req.email()));
        return OrderView.of(order, gateway.isTest());
    }

    @GetMapping("/orders/{id}")
    public OrderView get(@PathVariable Long id, Authentication auth) {
        return OrderView.of(orders.mine(current(auth), id), gateway.isTest());
    }

    @GetMapping("/orders")
    public List<OrderView> mine(Authentication auth) {
        return orders.history(current(auth)).stream().map(o -> OrderView.brief(o, gateway.isTest())).toList();
    }

    private User current(Authentication auth) {
        User user = SignedInAccount.of(auth, users::findByUsername);
        if (user == null) throw new SecurityException("Not authenticated");
        return user;
    }
}
