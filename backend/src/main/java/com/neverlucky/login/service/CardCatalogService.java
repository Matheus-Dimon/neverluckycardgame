package com.neverlucky.login.service;

import com.neverlucky.login.model.Card;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * Single source of truth for all card definitions — mirrors CARD_OPTIONS in frontend/src/utils/cards.js.
 * An effect that ends in _N does N (BATTLECRY_DAMAGE_ALL_2: 2 damage); see GameService.sizeOf.
 * Never hardcode card stats elsewhere; always call this service.
 */
@Service
public class CardCatalogService {

    private static final Map<String, CardDef> CATALOG = new HashMap<>();

    static {
        // ── Player 1 cards ──
        add("p1_001", "Tonico Broquel",     "WARRIOR",  1,  2,  4,  0, "Common",    "TAUNT");
        add("p1_002", "Zeca Estilingue",    "ARCHER",   1,  2,  2,  0, "Common",    "BATTLECRY_DAMAGE_ALL_1");
        add("p1_003", "Frei Mingau",        "CLERIC",   1,  0,  3,  3, "Common",    "BATTLECRY_HEAL_TARGET_2");
        add("p1_004", "Juca Apressado",     "WARRIOR",  2,  4,  3,  0, "Common",    "CHARGE");
        add("p1_005", "Besta Quadrada",     "ARCHER",   2,  3,  4,  0, "Common",    "LIFESTEAL");
        add("p1_006", "Dona Bigorna",       "WARRIOR",  3,  4,  6,  0, "Common",    "TAUNT");
        add("p1_007", "Irmã Muralha",       "CLERIC",   2,  0,  5,  3, "Common",    "TAUNT");
        add("p1_008", "Chico Chuvisco",     "ARCHER",   3,  4,  4,  0, "Common",    "BATTLECRY_DAMAGE_ALL_1");
        add("p1_009", "Madre Fofoca",       "CLERIC",   3,  0,  5,  4, "Common",    "BATTLECRY_DRAW_1");
        add("p1_010", "Sir Banho-Tomado",   "WARRIOR",  4,  6,  6,  0, "Common",    "SHIELD_FIRST_TURN");
        add("p1_011", "Zé Sanguessuga",     "ARCHER",   4,  5,  5,  0, "Common",    "LIFESTEAL");
        add("p1_012", "Padre Cataplasma",   "CLERIC",   4,  0,  6,  5, "Common",    "BATTLECRY_HEAL_TARGET_4");
        add("p1_013", "Capitã Berrante",    "WARRIOR",  5,  5,  6,  0, "Rare",      "BATTLECRY_BUFF_ALLIES_1");
        add("p1_014", "Mago Estopim",       "ARCHER",   5,  7,  5,  0, "Rare",      "DEATHRATTLE_DAMAGE_3");
        add("p1_015", "Bispo Barricada",    "CLERIC",   5,  0,  9,  5, "Rare",      "TAUNT");
        add("p1_016", "Duque Sem-Freio",    "WARRIOR",  6,  7,  7,  0, "Rare",      "CHARGE");
        add("p1_017", "Mestre Nem-Vi",      "ARCHER",   6,  7,  6,  0, "Rare",      "SHIELD_FIRST_TURN");
        add("p1_018", "Abade Biblioteca",   "CLERIC",   6,  0,  7,  6, "Rare",      "BATTLECRY_DRAW_2");
        add("p1_019", "Marechala Tranca",   "WARRIOR",  7,  6,  7,  0, "Epic",      "TAUNT", "BATTLECRY_BUFF_ALLIES_1");
        add("p1_020", "Madame Trovoada",    "ARCHER",   7,  7,  6,  0, "Epic",      "BATTLECRY_DAMAGE_ALL_2");
        add("p1_021", "Santa Paciência",    "CLERIC",   7,  0,  8,  7, "Epic",      "SHIELD_FIRST_TURN", "BATTLECRY_HEAL_TARGET_4");
        add("p1_022", "Barão Cotovelo",     "WARRIOR",  8,  7,  9,  0, "Epic",      "CHARGE", "LIFESTEAL");
        add("p1_023", "Dragão Poupança",    "ARCHER",   8,  8,  7,  0, "Epic",      "BATTLECRY_DRAW_2");
        add("p1_024", "Titã de Latão",      "WARRIOR",  9,  9,  10,  0, "Legendary", "TAUNT", "SHIELD_FIRST_TURN");
        add("p1_025", "Fênix Teimosa",      "ARCHER",   9,  8,  6,  0, "Legendary", "DEATHRATTLE_DAMAGE_5", "LIFESTEAL");
        add("p1_026", "Anjo de Plantão",    "CLERIC",   9,  0,  10,  8, "Legendary", "TAUNT", "BATTLECRY_HEAL_TARGET_6");
        add("p1_027", "Rei Zé Primeiro",    "WARRIOR", 10,  8,  8,  0, "Legendary", "TAUNT", "BATTLECRY_BUFF_ALLIES_2");
        add("p1_028", "Robina Mil-Setas",   "ARCHER",  10,  9,  6,  0, "Legendary", "CHARGE", "BATTLECRY_DAMAGE_ALL_2");
        add("p1_029", "Oráculo Sincero",    "CLERIC",   8,  0,  9,  7, "Epic",      "BATTLECRY_HEAL_TARGET_6", "BATTLECRY_DRAW_1");
        add("p1_030", "Papisa Aleluia",     "CLERIC",  10,  0,  8,  9, "Legendary", "BATTLECRY_HEAL_TARGET_8", "BATTLECRY_DRAW_2");

        // ── Player 2 cards ──
        add("p2_001", "Zé Caveirinha",      "WARRIOR",  1,  3,  3,  0, "Common",    "DEATHRATTLE_DAMAGE_1");
        add("p2_002", "Goblin Cuspe",       "ARCHER",   1,  3,  2,  0, "Common",    "LIFESTEAL");
        add("p2_003", "Coroinha Zumbi",     "CLERIC",   1,  0,  3,  3, "Common",    "TAUNT");
        add("p2_004", "Zumbi Preguiça",     "WARRIOR",  2,  3,  5,  0, "Common",    "TAUNT");
        add("p2_005", "Dona Aranha",        "ARCHER",   2,  3,  3,  0, "Common",    "BATTLECRY_DAMAGE_ALL_1");
        add("p2_006", "Orc Pavio-Curto",    "WARRIOR",  3,  5,  4,  0, "Common",    "CHARGE");
        add("p2_007", "Corvo Escrivão",     "CLERIC",   2,  0,  4,  3, "Common",    "BATTLECRY_DRAW_1");
        add("p2_008", "Vampira Beijoca",    "ARCHER",   3,  4,  5,  0, "Common",    "LIFESTEAL");
        add("p2_009", "Necro Nando",        "CLERIC",   3,  0,  5,  4, "Common",    "BATTLECRY_HEAL_TARGET_4");
        add("p2_010", "Cavaleiro Breu",     "WARRIOR",  4,  5,  7,  0, "Common",    "TAUNT");
        add("p2_011", "Bruxa Caldeirão",    "ARCHER",   4,  6,  4,  0, "Common",    "DEATHRATTLE_DAMAGE_3");
        add("p2_012", "Doutor Peste",       "CLERIC",   4,  0,  6,  5, "Common",    "BATTLECRY_DRAW_1");
        add("p2_013", "Chefe Quebra-Osso",  "WARRIOR",  5,  6,  5,  0, "Rare",      "BATTLECRY_BUFF_ALLIES_1");
        add("p2_014", "Devorador Guloso",   "ARCHER",   5,  7,  4,  0, "Rare",      "CHARGE");
        add("p2_015", "Bruxo Cogumelo",     "CLERIC",   5,  0,  8,  6, "Rare",      "TAUNT");
        add("p2_016", "Seu Remendo",        "WARRIOR",  6,  7,  7,  0, "Rare",      "DEATHRATTLE_DAMAGE_4");
        add("p2_017", "Diabo Estagiário",   "ARCHER",   6,  8,  5,  0, "Rare",      "BATTLECRY_DAMAGE_ALL_1");
        add("p2_018", "Lich Resfriado",     "CLERIC",   6,  0,  7,  7, "Rare",      "BATTLECRY_HEAL_TARGET_6");
        add("p2_019", "General Lápide",     "WARRIOR",  7,  6,  8,  0, "Epic",      "TAUNT", "CHARGE");
        add("p2_020", "Dona Olhuda",        "ARCHER",   7,  6,  7,  0, "Epic",      "BATTLECRY_DRAW_2");
        add("p2_021", "Gárgula Carola",     "CLERIC",   7,  0,  10,  7, "Epic",      "SHIELD_FIRST_TURN");
        add("p2_022", "Conde Penteado",     "WARRIOR",  8,  8,  8,  0, "Epic",      "LIFESTEAL", "TAUNT");
        add("p2_023", "Dragão Azia",        "ARCHER",   8,  7,  6,  0, "Epic",      "BATTLECRY_DAMAGE_ALL_3");
        add("p2_024", "Titã Desmorona",     "WARRIOR",  9,  8,  9,  0, "Legendary", "TAUNT", "DEATHRATTLE_DAMAGE_5");
        add("p2_025", "Hidra Indecisa",     "ARCHER",   9,  9,  7,  0, "Legendary", "LIFESTEAL", "SHIELD_FIRST_TURN");
        add("p2_026", "Anjo Demitido",      "CLERIC",   9,  0,  8,  8, "Legendary", "BATTLECRY_BUFF_ALLIES_2");
        add("p2_027", "Rei Rabugento",      "WARRIOR", 10,  9,  8,  0, "Legendary", "CHARGE", "BATTLECRY_BUFF_ALLIES_1");
        add("p2_028", "Morte Pontual",      "ARCHER",  10,  8,  6,  0, "Legendary", "BATTLECRY_DAMAGE_ALL_3", "DEATHRATTLE_DAMAGE_4");
        add("p2_029", "Madame Urucubaca",   "CLERIC",   8,  0,  8,  7, "Epic",      "BATTLECRY_DRAW_1", "BATTLECRY_BUFF_ALLIES_1");
        add("p2_030", "Vovó das Trevas",    "CLERIC",  10,  0,  9,  10, "Legendary", "TAUNT", "BATTLECRY_HEAL_TARGET_8");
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
