package com.neverlucky.login.cosmetics;

import com.neverlucky.login.config.SignedInAccount;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.BotService;
import com.neverlucky.login.service.RankedService;
import com.neverlucky.login.service.UserService;
import com.neverlucky.login.payments.PaymentGateway;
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
    private final PaymentGateway gateway;
    private final BotService bots;
    private final RankedService ranked;

    public CosmeticController(CosmeticCatalog catalog, CosmeticService cosmetics, UserService users,
                              PaymentGateway gateway, BotService bots, RankedService ranked) {
        this.catalog = catalog;
        this.cosmetics = cosmetics;
        this.users = users;
        this.gateway = gateway;
        this.bots = bots;
        this.ranked = ranked;
    }

    /** purchasesEnabled: the shop flag is on and a payment provider is set; otherwise "coming soon". */
    @GetMapping("/catalog")
    public Map<String, Object> catalog() {
        List<CatalogEntry> items = catalog.all().stream().filter(CosmeticItem::active).map(CatalogEntry::of).toList();
        return Map.of("purchasesEnabled", gateway.canSell(), "items", items);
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

    /** public name -> slot -> item, for the players of a match. Asked once when it starts.
     * A bot owns nothing: it wears the set drawn for the ranked match the caller is in (BotService.lookFor). */
    @GetMapping("/equipped")
    public Map<String, Map<String, String>> equipped(@RequestParam("users") String usernames, Authentication auth) {
        User me = current(auth);
        Map<Long, String> names = new LinkedHashMap<>();
        Set<Long> botIds = new HashSet<>();
        Arrays.stream(usernames.split(",")).map(String::trim).filter(n -> !n.isEmpty()).distinct()
                .limit(MAX_PLAYERS_ASKED)
                .forEach(name -> {
                    User user = users.findByPublicName(name);
                    if (user == null || user.isDeleted()) return;
                    names.put(user.getId(), user.getPublicName());
                    if (user.isBot()) botIds.add(user.getId());
                });
        Map<Long, Map<String, String>> byId = cosmetics.equippedOf(names.keySet());
        Map<String, Map<String, String>> result = new LinkedHashMap<>();
        Long game = botIds.isEmpty() ? null : ranked.activeGame(me.getId());
        names.forEach((id, name) -> result.put(name, game != null && botIds.contains(id)
                ? bots.lookFor(name, game, ranked.heroIn(game, id)) : byId.getOrDefault(id, Map.of())));
        return result;
    }

    private User current(Authentication auth) {
        User user = SignedInAccount.of(auth, users::findByUsername);
        if (user == null) throw new SecurityException("Not authenticated");
        return user;
    }
}
