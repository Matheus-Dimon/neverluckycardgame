package com.neverlucky.login.service;

import com.neverlucky.login.model.Card;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * Single source of truth for all card definitions — mirrors frontend/src/utils/constants.js.
 * Never hardcode card stats elsewhere; always call this service.
 */
@Service
public class CardCatalogService {

    private static final Map<String, CardDef> CATALOG = new HashMap<>();

    static {
        // ── Player 1 cards ──────────────────────────────────────────────────
        add("p1_001", "Escudeiro",        "WARRIOR", 1, 2, 4, 0, "Common", "TAUNT");
        add("p1_002", "Arqueiro Novato",  "ARCHER",  1, 3, 2, 0, "Common", "BATTLECRY_DAMAGE_ALL");
        add("p1_003", "Acólito",          "CLERIC",  1, 0, 3, 3, "Common", "BATTLECRY_HEAL_TARGET");
        add("p1_004", "Lanceiro",         "WARRIOR", 2, 4, 3, 0, "Common", "CHARGE");
        add("p1_005", "Besteiro",         "ARCHER",  2, 4, 3, 0, "Common", "LIFESTEAL");
        add("p1_006", "Cavaleiro",        "WARRIOR", 3, 4, 5, 0, "Common", "CHARGE");
        add("p1_007", "Guardião",         "WARRIOR", 3, 3, 6, 0, "Common", "TAUNT");
        add("p1_008", "Atirador Elite",   "ARCHER",  3, 5, 3, 0, "Common", "BATTLECRY_DAMAGE_ALL");
        add("p1_009", "Curandeiro",       "CLERIC",  3, 0, 5, 4, "Common", "BATTLECRY_DRAW");
        add("p1_010", "Paladino",         "WARRIOR", 4, 5, 6, 0, "Common", "SHIELD_FIRST_TURN");
        add("p1_011", "Caçador",          "ARCHER",  4, 6, 4, 0, "Common", "LIFESTEAL");
        add("p1_012", "Sacerdote",        "CLERIC",  4, 0, 6, 5, "Common", "BATTLECRY_DRAW");
        add("p1_013", "Capitão",          "WARRIOR", 5, 4, 6, 0, "Rare",   "BATTLECRY_BUFF_ALLIES");
        add("p1_014", "Mago de Guerra",   "ARCHER",  5, 6, 4, 0, "Rare",   "DEATHRATTLE_DAMAGE");
        add("p1_015", "Bispo",            "CLERIC",  5, 0, 6, 4, "Rare",   "TAUNT");
        add("p1_016", "Campeão",          "WARRIOR", 6, 6, 6, 0, "Rare",   "CHARGE");
        add("p1_017", "Arquimago",        "ARCHER",  6, 7, 5, 0, "Rare",   "SHIELD_FIRST_TURN");
        add("p1_018", "Sumo Sacerdote",   "CLERIC",  6, 0, 7, 5, "Rare",   "BATTLECRY_HEAL_TARGET");
        add("p1_019", "General",          "WARRIOR", 7, 7, 7, 0, "Epic",   "TAUNT", "BATTLECRY_BUFF_ALLIES");
        add("p1_020", "Invocador",        "ARCHER",  7, 6, 6, 0, "Epic",   "BATTLECRY_DRAW");
        add("p1_021", "Arquiclérigo",     "CLERIC",  7, 0, 8, 6, "Epic",   "SHIELD_FIRST_TURN");
        add("p1_022", "Comandante",       "WARRIOR", 8, 8, 7, 0, "Epic",   "CHARGE", "LIFESTEAL");
        add("p1_023", "Dragão",           "ARCHER",  8, 9, 8, 0, "Epic",   "BATTLECRY_DAMAGE_ALL");
        add("p1_024", "Titã Dourado",     "WARRIOR", 9, 9, 9, 0, "Legendary", "TAUNT", "SHIELD_FIRST_TURN");
        add("p1_025", "Fênix",            "ARCHER",  9, 10, 7, 0, "Legendary", "DEATHRATTLE_DAMAGE", "LIFESTEAL");
        add("p1_026", "Anjo Guardião",    "CLERIC",  9, 0, 10, 8, "Legendary", "TAUNT");
        add("p1_027", "Rei Lendário",     "WARRIOR", 10, 10, 10, 0, "Legendary", "CHARGE", "TAUNT", "BATTLECRY_BUFF_ALLIES");
        add("p1_028", "Arqueiro Divino",  "ARCHER",  10, 12, 8, 0, "Legendary", "CHARGE", "BATTLECRY_DAMAGE_ALL");
        add("p1_029", "Oráculo",          "CLERIC",  8, 0, 8, 7, "Epic",   "BATTLECRY_DRAW");
        add("p1_030", "Berserker",        "WARRIOR", 5, 7, 3, 0, "Rare",   "CHARGE", "DEATHRATTLE_DAMAGE");

        // ── Player 2 cards ──────────────────────────────────────────────────
        add("p2_001", "Esqueleto",          "WARRIOR", 1, 1, 2, 0, "Common", "TAUNT");
        add("p2_002", "Lançador Dardo",     "ARCHER",  1, 2, 1, 0, "Common", "BATTLECRY_DAMAGE_ALL");
        add("p2_003", "Vampiro",            "CLERIC",  1, 0, 2, 2, "Common", "BATTLECRY_HEAL_TARGET");
        add("p2_004", "Zumbi",              "WARRIOR", 2, 2, 3, 0, "Common", "CHARGE");
        add("p2_005", "Aranha Gigante",     "ARCHER",  2, 3, 2, 0, "Common", "LIFESTEAL");
        add("p2_006", "Orc Guerreiro",      "WARRIOR", 3, 3, 4, 0, "Common", "CHARGE");
        add("p2_007", "Golem",              "WARRIOR", 3, 2, 5, 0, "Common", "TAUNT");
        add("p2_008", "Necromante",         "CLERIC",  3, 0, 4, 3, "Common", "BATTLECRY_HEAL_TARGET");
        add("p2_009", "Lich",               "CLERIC",  4, 0, 5, 4, "Common", "BATTLECRY_HEAL_TARGET");
        add("p2_010", "Cavaleiro das Trevas","WARRIOR", 4, 4, 5, 0, "Common", "SHIELD_FIRST_TURN");
        add("p2_011", "Feiticeiro",         "ARCHER",  4, 5, 3, 0, "Common", "LIFESTEAL");
        add("p2_012", "Bruxo",              "CLERIC",  4, 0, 5, 4, "Common", "BATTLECRY_DRAW");
        add("p2_013", "Senhor Orc",         "WARRIOR", 5, 4, 6, 0, "Rare",   "BATTLECRY_BUFF_ALLIES");
        add("p2_014", "Devorador",          "ARCHER",  5, 6, 4, 0, "Rare",   "DEATHRATTLE_DAMAGE");
        add("p2_015", "Sumo Bruxo",         "CLERIC",  5, 0, 6, 4, "Rare",   "TAUNT");
        add("p2_016", "Abominação",         "WARRIOR", 6, 6, 6, 0, "Rare",   "CHARGE");
        add("p2_017", "Demônio",            "ARCHER",  6, 7, 5, 0, "Rare",   "SHIELD_FIRST_TURN");
        add("p2_018", "Arqui-Lich",         "CLERIC",  6, 0, 7, 5, "Rare",   "BATTLECRY_HEAL_TARGET");
        add("p2_019", "General Morto-Vivo", "WARRIOR", 7, 7, 7, 0, "Epic",   "TAUNT", "BATTLECRY_BUFF_ALLIES");
        add("p2_020", "Invocador Sombrio",  "ARCHER",  7, 6, 6, 0, "Epic",   "BATTLECRY_DRAW");
        add("p2_021", "Gárgula",            "WARRIOR", 7, 6, 8, 0, "Epic",   "SHIELD_FIRST_TURN");
        add("p2_022", "Lorde das Sombras",  "WARRIOR", 8, 8, 7, 0, "Epic",   "CHARGE", "LIFESTEAL");
        add("p2_023", "Dragão Negro",       "ARCHER",  8, 9, 8, 0, "Epic",   "BATTLECRY_DAMAGE_ALL");
        add("p2_024", "Titã das Trevas",    "WARRIOR", 9, 9, 9, 0, "Legendary", "TAUNT", "SHIELD_FIRST_TURN");
        add("p2_025", "Hidra",              "ARCHER",  9, 10, 7, 0, "Legendary", "DEATHRATTLE_DAMAGE", "LIFESTEAL");
        add("p2_026", "Anjo Caído",         "CLERIC",  9, 0, 10, 8, "Legendary", "TAUNT", "BATTLECRY_HEAL_TARGET");
        add("p2_027", "Rei Lich",           "WARRIOR", 10, 10, 10, 0, "Legendary", "CHARGE", "TAUNT", "BATTLECRY_BUFF_ALLIES");
        add("p2_028", "Arqueiro das Trevas","ARCHER",  10, 12, 8, 0, "Legendary", "CHARGE", "BATTLECRY_DAMAGE_ALL");
        add("p2_029", "Oráculo Sombrio",    "CLERIC",  8, 0, 8, 7, "Epic",   "BATTLECRY_DRAW", "BATTLECRY_HEAL_TARGET");
        add("p2_030", "Destruidor",         "WARRIOR", 5, 7, 3, 0, "Rare",   "CHARGE", "DEATHRATTLE_DAMAGE");
    }

    private static void add(String id, String name, String type,
                             int mana, int atk, int def, int heal,
                             String rarity, String... effects) {
        CATALOG.put(id, new CardDef(id, name, type, mana, atk, def, heal, rarity,
                                    Arrays.asList(effects)));
    }

    public Optional<CardDef> find(String cardId) {
        return Optional.ofNullable(CATALOG.get(cardId));
    }

    /** Build a fresh Card entity instance for use in a game. */
    public Card buildCard(String cardId, int turnCount) {
        CardDef def = CATALOG.get(cardId);
        if (def == null) throw new IllegalArgumentException("Unknown card id: " + cardId);

        Card card = new Card();
        card.setCardId(def.id());
        // Not the clock: two copies built in a row can read the same instant
        card.setUniqueId(def.id() + "_" + UUID.randomUUID().toString().substring(0, 13));
        card.setName(def.name());
        card.setMana(def.mana());
        card.setAttack(def.attack());
        card.setDefense(def.defense());
        card.setHealValue(def.healValue() > 0 ? def.healValue() : null);
        card.setRarity(def.rarity());
        card.setUnitType(Card.UnitType.valueOf(def.unitType()));
        card.setEffects(new ArrayList<>(def.effects()));
        card.setCanAttack(false);
        card.setImmuneFirstTurn(false);
        card.setTurnPlayed(-1);
        card.setCurrentTurn(turnCount);
        return card;
    }

    /** All known card IDs — used for validation. */
    public boolean exists(String cardId) {
        return CATALOG.containsKey(cardId);
    }

    public record CardDef(
        String id,
        String name,
        String unitType,
        int mana,
        int attack,
        int defense,
        int healValue,
        String rarity,
        List<String> effects
    ) {}
}
