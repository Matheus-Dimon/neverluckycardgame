package com.neverlucky.login.service;

import com.neverlucky.login.cosmetics.CosmeticCatalog;
import com.neverlucky.login.cosmetics.CosmeticItem;
import com.neverlucky.login.cosmetics.CosmeticService;
import com.neverlucky.login.dto.PresetDTO;
import com.neverlucky.login.dto.PresetRequest;
import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.Preset;
import com.neverlucky.login.repository.PresetRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/** Setups saved in the player's account. Only complete, playable setups are ever stored. */
@Service
@Transactional
public class PresetService {

    static final int MAX_PRESETS     = 3; // every account; the shop sells more (EXTRA_SLOTS)
    /** The items of the shop that add places for decks, and how many each adds (CosmeticCatalog). */
    static final Map<String, Integer> EXTRA_SLOTS = Map.of("slots_deck_3", 3, "slots_deck_6", 6);
    static final int DECK_MIN        = 15;
    static final int DECK_MAX        = 20;
    static final int MAX_CARD_COPIES = 3;
    static final int PASSIVES        = 3;
    static final int POWERS          = 3;

    // Mirror the P1 options in frontend/src/utils/constants.js: whoever is looking at the
    // screen always picks from the P1 side.
    private static final Set<String> PASSIVE_IDS = Set.of(
            "passive_hp_boost", "passive_atk_boost", "passive_mana_regen", "passive_card_draw",
            "passive_armor_start", "passive_hp_hero", "passive_cheaper_minions",
            "passive_charge_melee", "passive_ranged_damage", "passive_hero_power_cheap",
            "passive_spell_power", "passive_taunt_guard", "passive_charge_fury");
    private static final Set<String> POWER_IDS = Set.of(
            "p1_fireblast", "p1_divine_healing", "p1_armor", "p1_draw",
            "p1_charge", "p1_damage_all", "p1_mana_boost", "p1_resurrect", "p1_storage",
            "p1_call", "p1_siphon", "p1_empower");

    private final PresetRepository presets;
    private final CardCatalogService catalog;
    private final CosmeticService cosmetics;
    private final CosmeticCatalog looks;
    private final TalentService heroTrees;

    public PresetService(PresetRepository presets, CardCatalogService catalog, CosmeticService cosmetics, CosmeticCatalog looks,
                         TalentService heroTrees) {
        this.presets = presets;
        this.catalog = catalog;
        this.cosmetics = cosmetics;
        this.looks = looks;
        this.heroTrees = heroTrees;
    }

    /** The places a deck's look covers: what is worn in every match, and the skin of the deck's hero. */
    static List<String> lookSlots(Hero hero) {
        return List.of("HERO_SKIN:" + hero, "HERO_WEAPON:" + hero, "CARD_FRAME", "BOARD", "TITLE", "BADGE", "VICTORY_ANIMATION");
    }

    /** The hero's own weapon, chosen for a deck: "HERO_WEAPON:MAGE=". No entry at all is a deck saved before the weapons. */
    private static boolean plainWeapon(String place, String item) {
        return place.startsWith("HERO_WEAPON:") && item.isEmpty();
    }

    /**
     * The look to keep, "SLOT=item": only what the account may wear (its own, or lent for a day), in a place of the deck's look, one each.
     * Anything else is left out rather than refused, so a deck is always saved.
     */
    private String keptLook(Long userId, Hero hero, List<String> wanted) {
        List<String> places = lookSlots(hero);
        Map<String, String> kept = new java.util.LinkedHashMap<>();
        for (String entry : wanted) {
            if (entry == null) continue;
            String[] parts = entry.split("=", 2);
            if (parts.length != 2 || !places.contains(parts[0]) || kept.containsKey(parts[0])) continue;
            if (plainWeapon(parts[0], parts[1])) kept.put(parts[0], "");
            looks.find(parts[1]).filter(CosmeticItem::wearable).filter(item -> item.slot().equals(parts[0]))
                    .filter(item -> cosmetics.canWear(userId, item.id()))
                    .ifPresent(item -> kept.put(parts[0], item.id()));
        }
        return String.join(",", kept.entrySet().stream().map(e -> e.getKey() + "=" + e.getValue()).toList());
    }

    /**
     * Puts on the look saved with the deck: each of its places gets the deck's item, or the look of
     * everyone when the deck has none there or the item is no longer owned. A deck with no look changes nothing,
     * and one saved before the giant weapons, which says nothing of them, leaves the one worn in the hero's hands.
     */
    public Map<String, String> wear(Long userId, int slot) {
        Preset preset = presets.findByUserIdAndSlot(userId, slot)
                .orElseThrow(() -> new IllegalArgumentException("No preset saved in slot " + slot));
        Map<String, String> equipped = null;
        List<String> saved = PresetDTO.looksOf(preset.getLooks());
        if (saved == null) return cosmetics.inventory(userId).equipped();
        Map<String, String> wanted = new java.util.HashMap<>();
        for (String entry : saved) {
            String[] parts = entry.split("=", 2);
            if (parts.length == 2) wanted.put(parts[0], parts[1]);
        }
        for (String place : lookSlots(preset.getHero())) {
            String item = wanted.get(place);
            if (item == null && place.startsWith("HERO_WEAPON:")) continue;
            equipped = item != null && cosmetics.canWear(userId, item) ? cosmetics.equip(userId, item) : cosmetics.unequip(userId, place);
        }
        return equipped;
    }

    /** How many decks the account can keep: the three of everyone and the ones it bought. */
    public int slots(Long userId) {
        return MAX_PRESETS + EXTRA_SLOTS.entrySet().stream()
                .filter(extra -> cosmetics.owns(userId, extra.getKey())).mapToInt(Map.Entry::getValue).sum();
    }

    /** A tree that a change of the rules made invalid counts as an empty one: the deck can still be played. */
    private static PresetDTO view(Preset preset) {
        boolean valid = TalentTree.valid(preset.getHero(), preset.getTalents());
        return PresetDTO.from(preset, valid ? preset.getTalents() : List.of());
    }

    public List<PresetDTO> list(Long userId) {
        return presets.findByUserIdOrderBySlot(userId).stream().map(PresetService::view).toList();
    }

    /** Whether the player has a setup that can go straight into a match: the ranked queue asks for one. */
    public boolean hasReady(Long userId) {
        return firstReady(userId).isPresent();
    }

    /** The first of those setups, in the order of the slots. */
    public Optional<PresetDTO> firstReady(Long userId) {
        return list(userId).stream().filter(this::isReady).findFirst();
    }

    /** All of those setups, in the order of the slots: the ranked bots play the owner's (BotService). */
    public List<PresetDTO> listReady(Long userId) {
        return list(userId).stream().filter(this::isReady).toList();
    }

    private boolean isReady(PresetDTO preset) {
        try {
            requireValidPassives(preset.passiveSkills());
            requireValidPowers(preset.heroPowers());
            requireValidDeck(preset.deckCards());
            return true;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    public PresetDTO get(Long userId, int slot) {
        return presets.findByUserIdAndSlot(userId, slot).map(PresetService::view)
                .orElseThrow(() -> new IllegalArgumentException("No preset saved in slot " + slot));
    }

    /** Saves into the slot, replacing whatever was there. */
    public PresetDTO save(Long userId, int slot, PresetRequest request) {
        requireValidSlot(slot, slots(userId));
        requireValidPassives(request.passiveSkills());
        requireValidPowers(request.heroPowers());
        requireValidDeck(request.deckCards());

        Preset preset = presets.findByUserIdAndSlot(userId, slot).orElseGet(Preset::new);
        preset.setUserId(userId);
        preset.setSlot(slot);
        preset.setName(request.name().trim());
        preset.setHero(request.hero() == null ? Hero.WARRIOR : request.hero());
        preset.setPassiveSkills(request.passiveSkills());
        preset.setDeckCards(request.deckCards());
        preset.setHeroPowers(request.heroPowers());
        if (request.talents() != null) {
            if (!TalentTree.valid(preset.getHero(), request.talents())) throw new IllegalArgumentException("Invalid talent tree");
            preset.setTalents(List.copyOf(request.talents()));
        } else if (preset.getId() == null || !TalentTree.valid(preset.getHero(), preset.getTalents())) {
            // Saved by the game from before, new or with another hero: the tree that game shows, the hero's
            preset.setTalents(heroTrees.list(userId).getOrDefault(preset.getHero(), List.of()));
        }
        if (request.looks() != null) preset.setLooks(keptLook(userId, preset.getHero(), request.looks()));
        return view(presets.save(preset));
    }

    public void delete(Long userId, int slot) {
        presets.deleteByUserIdAndSlot(userId, slot);
    }

    /** A deck in a slot past the account's slots (a refund took them back) stays, and can still be loaded or deleted. */
    private void requireValidSlot(int slot, int slots) {
        if (slot < 1 || slot > slots)
            throw new IllegalArgumentException("Slot must be between 1 and " + slots);
    }

    /**
     * The rules of a saved setup. The online setup checks each step with them too (GameService), and
     * so does the ranked bot (GameService.botStep). A missing list is refused like a wrong one.
     */
    void requireValidPassives(List<String> passives) {
        requireDistinct(passives, PASSIVES, PASSIVE_IDS, "passive skills");
    }

    void requireValidPowers(List<String> powers) {
        requireDistinct(powers, POWERS, POWER_IDS, "hero powers");
    }

    private void requireDistinct(List<String> ids, int count, Set<String> known, String what) {
        if (ids == null || ids.size() != count || new HashSet<>(ids).size() != count
                || !ids.stream().allMatch(id -> id != null && known.contains(id)))
            throw new IllegalArgumentException("Select exactly " + count + " different " + what);
    }

    void requireValidDeck(List<String> cards) {
        if (cards == null || cards.size() < DECK_MIN || cards.size() > DECK_MAX)
            throw new IllegalArgumentException("Deck must have from " + DECK_MIN + " to " + DECK_MAX + " cards");
        for (String card : cards) {
            if (card == null || !card.startsWith("p1_") || CardCatalogService.isToken(card) || !catalog.exists(card))
                throw new IllegalArgumentException("Unknown card: " + card);
            if (Collections.frequency(cards, card) > MAX_CARD_COPIES)
                throw new IllegalArgumentException("At most " + MAX_CARD_COPIES + " copies of each card");
        }
    }
}
