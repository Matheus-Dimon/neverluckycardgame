package com.neverlucky.login.payments;

import java.time.Instant;
import java.util.List;

/**
 * Something that can be bought: one cosmetic, or a pack of them. Always the exact items listed,
 * never a draw. saleStart/saleEnd: null is open; limit: null is no limit.
 */
public record ShopProduct(String id, Kind kind, List<String> items, int priceBrlCents, int priceUsdCents,
                          Instant saleStart, Instant saleEnd, Integer limit) {

    /** ITEM, SET (a look, a frame and a board that match) and PACK (the founder's) give their items; PASS opens a season's paid track; SUPPORTER gives 30 days of supporter; NICKNAME one change of nickname. */
    public enum Kind { ITEM, SET, PACK, PASS, SUPPORTER, NICKNAME }

    public boolean onSaleAt(Instant now) {
        return (saleStart == null || !now.isBefore(saleStart)) && (saleEnd == null || now.isBefore(saleEnd));
    }
}
