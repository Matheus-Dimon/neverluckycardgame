package com.neverlucky.login.payments;

import com.neverlucky.login.cosmetics.CosmeticCatalog;
import com.neverlucky.login.cosmetics.CosmeticItem;
import com.neverlucky.login.season.SeasonConfig;
import com.neverlucky.login.supporter.SupporterConfig;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * What the shop sells: every cosmetic sold alone (the product has the id of the item) and the
 * founder pack. Prices come from here and only from here.
 *
 * The founder pack: its exclusive frame and seal, and the name in the credits. Its price is
 * a proposal for the owner to set; the sale window (FOUNDER_SALE_START, FOUNDER_SALE_END) and an
 * optional limit (FOUNDER_LIMIT) come from the environment. With no limit, the shop shows how many
 * founders there are, never a made-up "few left".
 */
@Component
public class ProductCatalog {

    public static final String FOUNDER_PACK = "pack_fundador";
    public static final List<String> FOUNDER_ITEMS = List.of("frame_fundador", "badge_fundador");
    /** One change of the name the others see (NicknameService); the first choice is free. */
    public static final String NICKNAME = "troca_nickname";
    private static final ZoneId BRAZIL = ZoneId.of("America/Sao_Paulo");

    private final CosmeticCatalog cosmetics;
    private final ShopProduct founderPack;
    private final ShopProduct nickname;
    private final SeasonConfig season;
    private final SupporterConfig supporter;

    public ProductCatalog(CosmeticCatalog cosmetics, SeasonConfig season, SupporterConfig supporter,
                          @Value("${founder.price-brl-cents:2990}") int founderBrl,
                          @Value("${founder.price-usd-cents:2990}") int founderUsd,
                          @Value("${nickname.price-brl-cents:990}") int nicknamePrice,
                          @Value("${founder.sale-start:}") String saleStart,
                          @Value("${founder.sale-end:}") String saleEnd,
                          @Value("${founder.limit:}") String limit) {
        this.cosmetics = cosmetics;
        this.season = season;
        this.supporter = supporter;
        this.nickname = new ShopProduct(NICKNAME, ShopProduct.Kind.NICKNAME, List.of(), nicknamePrice, nicknamePrice, null, null, null);
        Integer max = limit == null || limit.isBlank() || Integer.parseInt(limit.trim()) <= 0 ? null : Integer.parseInt(limit.trim());
        this.founderPack = new ShopProduct(FOUNDER_PACK, ShopProduct.Kind.PACK, FOUNDER_ITEMS, founderBrl, founderUsd,
                instant(saleStart), instant(saleEnd), max);
    }

    /** "2027-01-31" (start of that day in Brasília) or a full instant; empty is none. */
    static Instant instant(String text) {
        if (text == null || text.isBlank()) return null;
        String value = text.trim();
        return value.length() == 10 ? LocalDate.parse(value).atStartOfDay(BRAZIL).toInstant() : Instant.parse(value);
    }

    public List<ShopProduct> all() {
        List<ShopProduct> products = new ArrayList<>();
        products.add(founderPack);
        passProduct().ifPresent(products::add);
        supporterProduct().ifPresent(products::add);
        products.add(nickname);
        for (CosmeticItem item : cosmetics.all()) {
            if (item.soldAlone()) products.add(single(item));
        }
        return products;
    }

    public Optional<ShopProduct> find(String id) {
        if (FOUNDER_PACK.equals(id)) return Optional.of(founderPack);
        if (NICKNAME.equals(id)) return Optional.of(nickname);
        if (season.passProductId().equals(id)) return passProduct();
        if (SupporterConfig.PRODUCT.equals(id)) return supporterProduct();
        return cosmetics.find(id).filter(CosmeticItem::soldAlone).map(ProductCatalog::single);
    }

    /** The paid track of the season on the calendar, on sale between its start and end. */
    private Optional<ShopProduct> passProduct() {
        if (!season.enabled()) return Optional.empty();
        return Optional.of(new ShopProduct(season.passProductId(), ShopProduct.Kind.PASS, List.of(),
                season.priceBrlCents(), season.priceUsdCents(), season.start(), season.end(), null));
    }

    private Optional<ShopProduct> supporterProduct() {
        if (!supporter.enabled()) return Optional.empty();
        return Optional.of(new ShopProduct(SupporterConfig.PRODUCT, ShopProduct.Kind.SUPPORTER, List.of(),
                supporter.priceBrlCents(), supporter.priceUsdCents(), null, null, null));
    }

    /** What kind of product an order was for, also after it left the shop (a refund comes later). */
    public static ShopProduct.Kind kindOf(String productId) {
        if (FOUNDER_PACK.equals(productId)) return ShopProduct.Kind.PACK;
        if (SeasonConfig.seasonOfProduct(productId) != null) return ShopProduct.Kind.PASS;
        if (SupporterConfig.PRODUCT.equals(productId)) return ShopProduct.Kind.SUPPORTER;
        if (NICKNAME.equals(productId)) return ShopProduct.Kind.NICKNAME;
        return ShopProduct.Kind.ITEM;
    }

    public ShopProduct founderPack() {
        return founderPack;
    }

    private static ShopProduct single(CosmeticItem item) {
        return new ShopProduct(item.id(), ShopProduct.Kind.ITEM, List.of(item.id()),
                item.priceBrlCents(), item.priceUsdCents(), null, null, null);
    }
}
