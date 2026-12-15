package com.neverlucky.login.payments;

import java.time.Instant;
import java.util.List;

/** An order as its owner sees it. The Pix code only while it can still be paid. */
public record OrderView(Long id, String reference, String productId, List<String> items, int amountCents,
                        String currency, String status, String statusDetail, String pixCode, String pixImage,
                        Instant createdAt, Instant expiresAt, Instant paidAt, boolean test) {

    static OrderView of(ShopOrder o, boolean test) {
        boolean open = o.isOpen();
        return new OrderView(o.getId(), o.reference(), o.getProductId(), o.itemList(), o.getAmountCents(),
                o.getCurrency(), o.getStatus().name(), o.getStatusDetail(),
                open ? o.getPixCode() : null, open ? o.getPixImage() : null,
                o.getCreatedAt(), o.getExpiresAt(), o.getPaidAt(), test);
    }

    /** Without the QR picture, for lists. */
    static OrderView brief(ShopOrder o, boolean test) {
        OrderView v = of(o, test);
        return new OrderView(v.id(), v.reference(), v.productId(), v.items(), v.amountCents(), v.currency(), v.status(),
                v.statusDetail(), null, null, v.createdAt(), v.expiresAt(), v.paidAt(), v.test());
    }
}
