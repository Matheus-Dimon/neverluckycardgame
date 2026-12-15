package com.neverlucky.login.cosmetics;

import com.neverlucky.login.model.User;
import com.neverlucky.login.service.UserService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;

import java.util.*;

/** The catalog, what the player owns and wears, and what the players of a match wear. */
@RestController
@RequestMapping("/api/cosmetics")
public class CosmeticController {

    /** One item as the shop and the game read it. soldAlone: it has a price and is in the shop. */
    public record CatalogEntry(String id, String type, String slot, String hero, String rarity, String origin,
                               Map<String, String> name, Map<String, String> description,
                               int priceBrlCents, int priceUsdCents, boolean soldAlone) {
        static CatalogEntry of(CosmeticItem item) {
            return new CatalogEntry(item.id(), item.type().name(), item.slot(),
                    item.hero() == null ? null : item.hero().name(), item.rarity(), item.origin().name(),
                    Map.of("pt", item.namePt(), "en", item.nameEn()),
                    Map.of("pt", item.descriptionPt(), "en", item.descriptionEn()),
                    item.priceBrlCents(), item.priceUsdCents(), item.soldAlone());
        }
    }

    public record EquipRequest(String itemId) {}

    private static final int MAX_PLAYERS_ASKED = 4;

    private final CosmeticCatalog catalog;
    private final CosmeticService cosmetics;
    private final UserService users;
    private final boolean purchasesEnabled;

    public CosmeticController(CosmeticCatalog catalog, CosmeticService cosmetics, UserService users,
                              @Value("${shop.purchases-enabled:false}") boolean purchasesEnabled) {
        this.catalog = catalog;
        this.cosmetics = cosmetics;
        this.users = users;
        this.purchasesEnabled = purchasesEnabled;
    }

    /** purchasesEnabled: false shows "coming soon" on every buy button. Nothing is charged here. */
    @GetMapping("/catalog")
    public Map<String, Object> catalog() {
        List<CatalogEntry> items = catalog.all().stream().filter(CosmeticItem::active).map(CatalogEntry::of).toList();
        return Map.of("purchasesEnabled", purchasesEnabled, "items", items);
    }

    @GetMapping("/me")
    public CosmeticService.Inventory mine(Authentication auth) {
        return cosmetics.inventory(current(auth).getId());
    }

    @PutMapping("/equip")
    public Map<String, String> equip(@RequestBody EquipRequest req, Authentication auth) {
        return cosmetics.equip(current(auth).getId(), req == null ? null : req.itemId());
    }

    @DeleteMapping("/equip/{slot}")
    public Map<String, String> unequip(@PathVariable String slot, Authentication auth) {
        return cosmetics.unequip(current(auth).getId(), slot);
    }

    /** username -> slot -> item, for the players of a match. Asked once when it starts. */
    @GetMapping("/equipped")
    public Map<String, Map<String, String>> equipped(@RequestParam("users") String usernames, Authentication auth) {
        current(auth);
        Map<Long, String> names = new LinkedHashMap<>();
        Arrays.stream(usernames.split(",")).map(String::trim).filter(n -> !n.isEmpty()).distinct()
                .limit(MAX_PLAYERS_ASKED)
                .forEach(name -> {
                    User user = users.findByUsername(name);
                    if (user != null && !user.isDeleted()) names.put(user.getId(), user.getUsername());
                });
        Map<Long, Map<String, String>> byId = cosmetics.equippedOf(names.keySet());
        Map<String, Map<String, String>> result = new LinkedHashMap<>();
        names.forEach((id, name) -> result.put(name, byId.getOrDefault(id, Map.of())));
        return result;
    }

    private User current(Authentication auth) {
        User user = auth == null ? null : users.findByUsername(auth.getName());
        if (user == null) throw new SecurityException("Not authenticated");
        return user;
    }
}
