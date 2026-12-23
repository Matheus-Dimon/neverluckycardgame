package com.neverlucky.login.service;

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
import java.util.Optional;
import java.util.Set;

/** Setups saved in the player's account. Only complete, playable setups are ever stored. */
@Service
@Transactional
public class PresetService {

    static final int MAX_PRESETS     = 3;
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

    public PresetService(PresetRepository presets, CardCatalogService catalog) {
        this.presets = presets;
        this.catalog = catalog;
    }

    public List<PresetDTO> list(Long userId) {
        return presets.findByUserIdOrderBySlot(userId).stream().map(PresetDTO::from).toList();
    }

    /** Whether the player has a setup that can go straight into a match: the ranked queue asks for one. */
    public boolean hasReady(Long userId) {
        return firstReady(userId).isPresent();
    }

    /** The first of those setups, in the order of the slots. */
    public Optional<PresetDTO> firstReady(Long userId) {
        return list(userId).stream().filter(this::isReady).findFirst();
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
        return presets.findByUserIdAndSlot(userId, slot).map(PresetDTO::from)
                .orElseThrow(() -> new IllegalArgumentException("No preset saved in slot " + slot));
    }

    /** Saves into the slot, replacing whatever was there. */
    public PresetDTO save(Long userId, int slot, PresetRequest request) {
        requireValidSlot(slot);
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
        return PresetDTO.from(presets.save(preset));
    }

    public void delete(Long userId, int slot) {
        presets.deleteByUserIdAndSlot(userId, slot);
    }

    private void requireValidSlot(int slot) {
        if (slot < 1 || slot > MAX_PRESETS)
            throw new IllegalArgumentException("Slot must be between 1 and " + MAX_PRESETS);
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
