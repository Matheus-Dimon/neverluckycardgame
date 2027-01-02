package com.neverlucky.login.service;

import com.neverlucky.login.model.Card;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * Single source of truth for all card definitions — mirrors CARD_OPTIONS in frontend/src/utils/cards.js.
 * An effect that ends in _N does N (BATTLECRY_DAMAGE_ALL_2: 2 damage); see GameService.sizeOf.
 * Never hardcode card stats elsewhere; always call this service.
 *
 * SPELL cards have no attack nor defense: their effects start with SPELL_ (MatchRules.castSpell).
 * The tokens (p1_t01, p2_t01) are brought by spells and powers and go in no deck.
 */
@Service
public class CardCatalogService {

    private static final Map<String, CardDef> CATALOG = new HashMap<>();
    private static final int FIRST_SHARED = 68; // the same in cards.js

    static {
        // ── Player 1 cards ──
        add("p1_001", "Velho Broquel",           "WARRIOR",   1,  2,  4,  0, "Common",    "TAUNT");
        add("p1_002", "Fundeiro da Vila",        "ARCHER",    1,  2,  2,  0, "Common",    "BATTLECRY_STRIKE_2");
        add("p1_003", "Irmão Esmoler",           "CLERIC",    1,  0,  3,  3, "Common",    "BATTLECRY_HEAL_TARGET_2");
        add("p1_004", "Escudeiro Afoito",        "WARRIOR",   2,  4,  3,  0, "Common",    "CHARGE");
        add("p1_005", "Besteira da Torre",       "ARCHER",    2,  3,  3,  0, "Common",    "BATTLECRY_STRIKE_2");
        add("p1_006", "Ferreira da Muralha",     "WARRIOR",   3,  4,  6,  0, "Common",    "TAUNT");
        add("p1_007", "Irmã Muralha",            "CLERIC",    2,  0,  5,  3, "Common",    "BATTLECRY_HEAL_TARGET_2");
        add("p1_008", "Sargento Saraivada",      "ARCHER",    3,  4,  4,  0, "Common",    "BATTLECRY_DAMAGE_ALL_1");
        add("p1_009", "Madre Confessora",        "CLERIC",    3,  0,  5,  4, "Common",    "BATTLECRY_DRAW_1");
        add("p1_010", "Cavaleiro Polido",        "WARRIOR",   4,  6,  6,  0, "Common",    "SHIELD_FIRST_TURN");
        add("p1_011", "Barbeiro Sangrador",      "ARCHER",    4,  5,  5,  0, "Common",    "LIFESTEAL");
        add("p1_012", "Padre Unguento",          "CLERIC",    4,  0,  6,  5, "Common",    "BATTLECRY_HEAL_TARGET_4");
        add("p1_013", "Capitã do Clarim",        "WARRIOR",   5,  5,  6,  0, "Rare",      "BATTLECRY_BUFF_ALLIES_1");
        add("p1_014", "Mestre da Pólvora",       "ARCHER",    5,  6,  5,  0, "Rare",      "DEATHRATTLE_DAMAGE_ALL_2");
        add("p1_015", "Bispo Baluarte",          "CLERIC",    5,  0,  8,  5, "Rare",      "BATTLECRY_FREEZE_STRONGEST");
        add("p1_016", "Duque Desenfreado",       "WARRIOR",   6,  7,  7,  0, "Rare",      "CHARGE");
        add("p1_017", "Vigia Invisível",         "ARCHER",    6,  7,  6,  0, "Rare",      "SHIELD_FIRST_TURN");
        add("p1_018", "Abade Arquivista",        "CLERIC",    6,  0,  7,  6, "Rare",      "BATTLECRY_DRAW_2");
        add("p1_019", "Marechala de Ferro",      "WARRIOR",   7,  6,  6,  0, "Epic",      "TAUNT", "BATTLECRY_BUFF_ALLIES_1", "BATTLECRY_SUMMON_1");
        add("p1_020", "Senhora das Tormentas",   "ARCHER",    7,  6,  5,  0, "Epic",      "BATTLECRY_DAMAGE_ALL_2", "BATTLECRY_STRIKE_4");
        add("p1_021", "Santa Paciência",         "CLERIC",    7,  0,  8,  7, "Epic",      "SHIELD_FIRST_TURN", "BATTLECRY_HEAL_ALL_3");
        add("p1_022", "Barão de Sangue",         "WARRIOR",   8,  7,  9,  0, "Epic",      "CHARGE", "LIFESTEAL", "BATTLECRY_FACE_2");
        add("p1_023", "Dragão Usurário",         "ARCHER",    8,  7,  7,  0, "Epic",      "BATTLECRY_DRAW_2", "BATTLECRY_STRIKE_4");
        add("p1_024", "Colosso de Bronze",       "WARRIOR",   9, 10, 10,  0, "Legendary", "TAUNT", "SHIELD_FIRST_TURN", "DEATHRATTLE_SUMMON_2");
        add("p1_025", "Fênix Rancorosa",         "ARCHER",    9,  8,  8,  0, "Legendary", "LIFESTEAL", "DEATHRATTLE_REBORN_5");
        add("p1_026", "Anjo da Vigília",         "CLERIC",    9,  0, 10,  9, "Legendary", "SHIELD_FIRST_TURN", "BATTLECRY_HEAL_ALL_4");
        add("p1_027", "Rei por Acaso",           "WARRIOR",  10,  8,  9,  0, "Legendary", "TAUNT", "BATTLECRY_SUMMON_2", "BATTLECRY_BUFF_ALLIES_1");
        add("p1_028", "Robina das Mil Setas",    "ARCHER",   10,  9,  7,  0, "Legendary", "CHARGE", "BATTLECRY_DAMAGE_ALL_4");
        add("p1_029", "Oráculo Implacável",      "CLERIC",    8,  0, 10,  8, "Epic",      "BATTLECRY_FREEZE_ALL", "BATTLECRY_DRAW_1");
        add("p1_030", "Alta Sacerdotisa",        "CLERIC",   10,  0,  9,  9, "Legendary", "BATTLECRY_RAISE_2", "BATTLECRY_HEAL_ALL_2");
        add("p1_031", "Batedora da Névoa",       "ARCHER",    1,  2,  3,  0, "Common",    "SHIELD_FIRST_TURN");
        add("p1_032", "Lâmina de Aluguel",       "WARRIOR",   2,  4,  4,  0, "Common",    "LIFESTEAL");
        add("p1_033", "Corista da Capela",       "CLERIC",    3,  0,  4,  3, "Common",    "BATTLECRY_BUFF_ALLIES_1");
        add("p1_034", "Batedor Real",            "ARCHER",    4,  5,  5,  0, "Common",    "BATTLECRY_DRAW_1");
        add("p1_035", "Sentinela do Portão",     "WARRIOR",   5,  6,  6,  0, "Rare",      "TAUNT", "DEATHRATTLE_DAMAGE_2");
        add("p1_036", "Abadessa de Aço",         "CLERIC",    6,  0,  7,  6, "Rare",      "SHIELD_FIRST_TURN", "BATTLECRY_HEAL_TARGET_4");
        add("p1_037", "Cavaleiro da Alvorada",   "WARRIOR",   7,  7,  6,  0, "Epic",      "CHARGE", "SHIELD_FIRST_TURN", "BATTLECRY_STRIKE_3");
        add("p1_038", "Caçadora Carmesim",       "ARCHER",    8,  8,  6,  0, "Epic",      "LIFESTEAL", "BATTLECRY_STRIKE_5");
        add("p1_039", "Inquisidor Solar",        "CLERIC",    9,  0,  9,  9, "Legendary", "BATTLECRY_EXECUTE");
        add("p1_040", "Grão-Mestre da Ordem",    "WARRIOR",  10,  9,  8,  0, "Legendary", "TAUNT", "LIFESTEAL", "BATTLECRY_BUFF_ALLIES_1", "BATTLECRY_ARMOR_10");
        add("p1_041", "Leitura Matinal",         "SPELL",     1,  0,  0,  0, "Common",    "SPELL_DRAW_1", "SPELL_ARMOR_2");
        add("p1_042", "Seta Abençoada",          "SPELL",     1,  0,  0,  0, "Common",    "SPELL_STRIKE_4");
        add("p1_043", "Bênção do Ferreiro",      "SPELL",     2,  0,  0,  0, "Common",    "SPELL_BUFF_3", "SPELL_ARMOR_1");
        add("p1_044", "Juramento do Escudo",     "SPELL",     2,  0,  0,  0, "Common",    "SPELL_GUARD_6");
        add("p1_045", "Julgamento",              "SPELL",     3,  0,  0,  0, "Common",    "SPELL_DAMAGE_6");
        add("p1_046", "Consagração",             "SPELL",     4,  0,  0,  0, "Common",    "SPELL_DAMAGE_ALL_3", "SPELL_FACE_3");
        add("p1_047", "Reforços da Milícia",     "SPELL",     5,  0,  0,  0, "Rare",      "SPELL_SUMMON_3");
        add("p1_048", "Ira Divina",              "SPELL",     6,  0,  0,  0, "Rare",      "SPELL_DESTROY");
        add("p1_049", "Noviço Copista",          "CLERIC",    1,  0,  3,  2, "Common",    "BATTLECRY_DRAW_1");
        add("p1_050", "Arqueira da Ameia",       "ARCHER",    2,  3,  4,  0, "Common",    "SHIELD_FIRST_TURN");
        add("p1_051", "Guarda do Portão",        "WARRIOR",   3,  2,  7,  0, "Common",    "TAUNT");
        add("p1_052", "Lanceiro Veterano",       "WARRIOR",   4,  5,  5,  0, "Common",    "CHARGE");
        add("p1_053", "Irmã da Misericórdia",    "CLERIC",    5,  0,  8,  5, "Rare",      "BATTLECRY_HEAL_TARGET_4");
        add("p1_054", "Mestre Balestreiro",      "ARCHER",    6,  5,  6,  0, "Rare",      "BATTLECRY_BUFF_ALLIES_1");
        add("p1_055", "Paladino Juramentado",    "WARRIOR",   8,  8,  8,  0, "Epic",      "TAUNT", "LIFESTEAL", "BATTLECRY_SHIELD");
        add("p1_056", "Chuva de Flechas",        "SPELL",     3,  0,  0,  0, "Common",    "SPELL_DAMAGE_RANGED_4", "SPELL_FACE_2");
        add("p1_057", "Sol do Juízo",            "SPELL",     6,  0,  0,  0, "Rare",      "SPELL_DAMAGE_ALL_5", "SPELL_FACE_2");
        add("p1_058", "Água Benta",              "SPELL",     1,  0,  0,  0, "Common",    "SPELL_HEAL_ALL_3");
        add("p1_059", "Marcha Real",             "SPELL",     2,  0,  0,  0, "Common",    "SPELL_READY", "SPELL_ARMOR_2");
        add("p1_060", "Muralha de Fé",           "SPELL",     6,  0,  0,  0, "Rare",      "SPELL_SHIELD", "SPELL_ARMOR_3");
        add("p1_061", "Excomunhão",              "SPELL",     4,  0,  0,  0, "Common",    "SPELL_SILENCE", "SPELL_STRIKE_6");
        add("p1_062", "Dublê do Rei",            "SPELL",     5,  0,  0,  0, "Rare",      "SPELL_COPY", "SPELL_ARMOR_4");
        add("p1_063", "Coroação",                "SPELL",     6,  0,  0,  0, "Rare",      "SPELL_DOUBLE", "SPELL_LIFESTEAL", "SPELL_DRAW_1");
        add("p1_064", "Cruzada",                 "SPELL",     7,  0,  0,  0, "Epic",      "SPELL_RALLY_3", "SPELL_READY", "SPELL_ARMOR_2");
        add("p1_065", "Chamado dos Mártires",    "SPELL",     8,  0,  0,  0, "Epic",      "SPELL_RAISE_3", "SPELL_HEAL_ALL_3");
        add("p1_066", "Milagre",                 "SPELL",     9,  0,  0,  0, "Legendary", "SPELL_HEAL_ALL_6", "SPELL_SHIELD", "SPELL_DRAW_2");
        add("p1_067", "Juízo Final",             "SPELL",    10,  0,  0,  0, "Legendary", "SPELL_DESTROY_ALL", "SPELL_SUMMON_2");
        // ── Player 2 cards ──
        add("p2_001", "Esqueleto Errante",       "WARRIOR",   1,  3,  3,  0, "Common",    "DEATHRATTLE_DAMAGE_1");
        add("p2_002", "Goblin da Zarabatana",    "ARCHER",    1,  3,  2,  0, "Common",    "BATTLECRY_STRIKE_1");
        add("p2_003", "Acólito Morto-Vivo",      "CLERIC",    1,  0,  3,  3, "Common",    "DEATHRATTLE_DAMAGE_1");
        add("p2_004", "Zumbi Arrastado",         "WARRIOR",   2,  3,  5,  0, "Common",    "TAUNT");
        add("p2_005", "Aranha Tecelã",           "ARCHER",    2,  3,  3,  0, "Common",    "BATTLECRY_FREEZE_STRONGEST");
        add("p2_006", "Orc Berserker",           "WARRIOR",   3,  5,  4,  0, "Common",    "CHARGE");
        add("p2_007", "Corvo Escrivão",          "CLERIC",    2,  0,  4,  3, "Common",    "BATTLECRY_DRAW_1");
        add("p2_008", "Vampira da Corte",        "ARCHER",    3,  4,  5,  0, "Common",    "LIFESTEAL");
        add("p2_009", "Necromante Insone",       "CLERIC",    3,  0,  4,  3, "Common",    "BATTLECRY_SUMMON_1");
        add("p2_010", "Cavaleiro do Breu",       "WARRIOR",   4,  5,  6,  0, "Common",    "TAUNT");
        add("p2_011", "Bruxa do Caldeirão",      "ARCHER",    4,  5,  4,  0, "Common",    "BATTLECRY_DRAIN_2");
        add("p2_012", "Médico da Peste",         "CLERIC",    4,  0,  6,  5, "Common",    "BATTLECRY_DAMAGE_ALL_1");
        add("p2_013", "Chefe Quebra-Ossos",      "WARRIOR",   5,  6,  5,  0, "Rare",      "BATTLECRY_BUFF_ALLIES_1");
        add("p2_014", "Devorador Faminto",       "WARRIOR",   5,  7,  4,  0, "Rare",      "CHARGE");
        add("p2_015", "Druida do Fungo",         "CLERIC",    5,  0,  7,  5, "Rare",      "BATTLECRY_WEAKEN_ALL_1");
        add("p2_016", "Abominação Costurada",    "WARRIOR",   6,  7,  7,  0, "Rare",      "DEATHRATTLE_SUMMON_2");
        add("p2_017", "Diabrete Aprendiz",       "ARCHER",    6,  7,  6,  0, "Rare",      "BATTLECRY_DAMAGE_ALL_1");
        add("p2_018", "Lich Febril",             "CLERIC",    6,  0,  6,  6, "Rare",      "DEATHRATTLE_REBORN_4");
        add("p2_019", "General da Lápide",       "WARRIOR",   7,  6,  7,  0, "Epic",      "TAUNT", "CHARGE", "DEATHRATTLE_SUMMON_2");
        add("p2_020", "Olho Vigilante",          "ARCHER",    7,  6,  7,  0, "Epic",      "BATTLECRY_FREEZE_ALL", "BATTLECRY_DRAW_1");
        add("p2_021", "Gárgula Devota",          "CLERIC",    7,  0,  8,  5, "Epic",      "SHIELD_FIRST_TURN", "BATTLECRY_DRAIN_4");
        add("p2_022", "Conde Carmesim",          "WARRIOR",   8,  7,  8,  0, "Epic",      "LIFESTEAL", "TAUNT", "DEATHRATTLE_REBORN_2");
        add("p2_023", "Dragão da Brasa",         "ARCHER",    8,  7,  7,  0, "Epic",      "BATTLECRY_DAMAGE_ALL_4");
        add("p2_024", "Titã em Ruínas",          "WARRIOR",   9, 10,  9,  0, "Legendary", "TAUNT", "DEATHRATTLE_DAMAGE_ALL_4");
        add("p2_025", "Hidra Indecisa",          "ARCHER",    9,  9,  8,  0, "Legendary", "LIFESTEAL", "SHIELD_FIRST_TURN", "BATTLECRY_STRIKE_3");
        add("p2_026", "Anjo Caído",              "CLERIC",    9,  0,  9,  8, "Legendary", "BATTLECRY_BUFF_ALLIES_2", "BATTLECRY_FACE_3");
        add("p2_027", "Rei Esqueleto",           "WARRIOR",  10, 10,  8,  0, "Legendary", "CHARGE", "BATTLECRY_SUMMON_2");
        add("p2_028", "Ceifadora Pontual",       "ARCHER",   10,  9,  8,  0, "Legendary", "BATTLECRY_EXECUTE", "DEATHRATTLE_DAMAGE_4");
        add("p2_029", "Vidente Agourenta",       "CLERIC",    8,  0,  9,  7, "Epic",      "BATTLECRY_DRAW_2", "BATTLECRY_FACE_4");
        add("p2_030", "Matriarca das Trevas",    "CLERIC",   10,  0,  9, 10, "Legendary", "SHIELD_FIRST_TURN", "BATTLECRY_RAISE_2");
        add("p2_031", "Saqueador Goblin",        "WARRIOR",   1,  3,  2,  0, "Common",    "CHARGE");
        add("p2_032", "Coveiro Devoto",          "CLERIC",    2,  0,  5,  3, "Common",    "DEATHRATTLE_SUMMON_1");
        add("p2_033", "Mariposa Sombria",        "ARCHER",    3,  5,  4,  0, "Common",    "SHIELD_FIRST_TURN");
        add("p2_034", "Lobisomem Uivante",       "WARRIOR",   4,  5,  6,  0, "Common",    "BATTLECRY_WEAKEN_ALL_1");
        add("p2_035", "Sacerdotisa Velada",      "CLERIC",    5,  0,  7,  5, "Rare",      "BATTLECRY_DRAW_1", "SHIELD_FIRST_TURN");
        add("p2_036", "Arauto Orc",              "ARCHER",    6,  6,  5,  0, "Rare",      "BATTLECRY_BUFF_ALLIES_1");
        add("p2_037", "Cavaleiro da Peste",      "WARRIOR",   7,  7,  7,  0, "Epic",      "LIFESTEAL", "DEATHRATTLE_DAMAGE_ALL_3");
        add("p2_038", "Sumo-Sacerdote Infernal", "CLERIC",    8,  0,  9,  7, "Epic",      "SHIELD_FIRST_TURN", "BATTLECRY_DAMAGE_ALL_2", "BATTLECRY_FACE_2");
        add("p2_039", "Serpe de Guerra",         "WARRIOR",   9,  8,  9,  0, "Legendary", "CHARGE", "SHIELD_FIRST_TURN", "BATTLECRY_DAMAGE_ALL_2");
        add("p2_040", "Arquimaga do Vazio",      "ARCHER",   10,  9,  9,  0, "Legendary", "BATTLECRY_DRAW_3", "BATTLECRY_STRIKE_5");
        add("p2_041", "Pacto Sombrio",           "SPELL",     1,  0,  0,  0, "Common",    "SPELL_DRAW_2", "SPELL_SELF_2");
        add("p2_042", "Toque Gélido",            "SPELL",     1,  0,  0,  0, "Common",    "SPELL_FREEZE_2");
        add("p2_043", "Drenar Vida",             "SPELL",     2,  0,  0,  0, "Common",    "SPELL_DRAIN_5");
        add("p2_044", "Sussurro do Abismo",      "SPELL",     2,  0,  0,  0, "Common",    "SPELL_BOUNCE");
        add("p2_045", "Vínculo Profano",         "SPELL",     3,  0,  0,  0, "Common",    "SPELL_LIFESTEAL", "SPELL_BUFF_3");
        add("p2_046", "Nevasca da Cripta",       "SPELL",     4,  0,  0,  0, "Common",    "SPELL_DAMAGE_ALL_2", "SPELL_FREEZE_ALL");
        add("p2_047", "Erguer os Mortos",        "SPELL",     5,  0,  0,  0, "Rare",      "SPELL_SUMMON_3");
        add("p2_048", "Toque da Morte",          "SPELL",     6,  0,  0,  0, "Rare",      "SPELL_DESTROY");
        add("p2_049", "Escriba Necrótico",       "CLERIC",    1,  0,  3,  2, "Common",    "BATTLECRY_DRAW_1");
        add("p2_050", "Aranha Espreitadora",     "ARCHER",    2,  3,  4,  0, "Common",    "SHIELD_FIRST_TURN");
        add("p2_051", "Carcereiro Ósseo",        "WARRIOR",   3,  2,  7,  0, "Common",    "TAUNT");
        add("p2_052", "Lobo Sombrio",            "WARRIOR",   4,  5,  5,  0, "Common",    "CHARGE");
        add("p2_053", "Sacerdote do Lamento",    "CLERIC",    5,  0,  8,  5, "Rare",      "BATTLECRY_HEAL_TARGET_4");
        add("p2_054", "Atiradora Espectral",     "ARCHER",    6,  6,  7,  0, "Rare",      "DEATHRATTLE_DAMAGE_3");
        add("p2_055", "Cavaleiro Vampírico",     "WARRIOR",   8,  8,  8,  0, "Epic",      "TAUNT", "LIFESTEAL", "DEATHRATTLE_DAMAGE_ALL_2");
        add("p2_056", "Névoa Ácida",             "SPELL",     3,  0,  0,  0, "Common",    "SPELL_DAMAGE_EVERYONE_3", "SPELL_DRAW_1");
        add("p2_057", "Mãos da Cripta",          "SPELL",     4,  0,  0,  0, "Common",    "SPELL_DAMAGE_MELEE_6", "SPELL_ARMOR_2");
        add("p2_058", "Mau-Olhado",              "SPELL",     1,  0,  0,  0, "Common",    "SPELL_WEAKEN_ALL_1", "SPELL_FACE_2");
        add("p2_059", "Oferenda Sombria",        "SPELL",     2,  0,  0,  0, "Common",    "SPELL_SUMMON_1", "SPELL_DRAW_1", "SPELL_SELF_2");
        add("p2_060", "Mordaça Tumular",         "SPELL",     3,  0,  0,  0, "Common",    "SPELL_SILENCE", "SPELL_STRIKE_5");
        add("p2_061", "Dízimo de Sangue",        "SPELL",     4,  0,  0,  0, "Common",    "SPELL_FACE_6", "SPELL_DRAW_2");
        add("p2_062", "Ritual dos Ossos",        "SPELL",     5,  0,  0,  0, "Rare",      "SPELL_RAISE_2", "SPELL_FACE_3");
        add("p2_063", "Peste Negra",             "SPELL",     6,  0,  0,  0, "Rare",      "SPELL_DAMAGE_ALL_3", "SPELL_WEAKEN_ALL_2", "SPELL_FACE_2");
        add("p2_064", "Eclipse",                 "SPELL",     7,  0,  0,  0, "Epic",      "SPELL_FREEZE_ALL", "SPELL_DAMAGE_ALL_4", "SPELL_FACE_2");
        add("p2_065", "Dominação",               "SPELL",     8,  0,  0,  0, "Epic",      "SPELL_STEAL");
        add("p2_066", "Exército das Sombras",    "SPELL",     9,  0,  0,  0, "Legendary", "SPELL_SUMMON_4", "SPELL_DRAW_1");
        add("p2_067", "Apocalipse",              "SPELL",    10,  0,  0,  0, "Legendary", "SPELL_DAMAGE_ALL_7", "SPELL_FACE_5");
        // ── Tokens: brought by spells and powers, in no deck ──
        add("p1_t01", "Recruta da Milícia",      "WARRIOR",   1,  2,  2,  0, "Common");
        add("p2_t01", "Carniçal Erguido",        "WARRIOR",   1,  2,  2,  0, "Common");
    }

    static {
        // ── 1 January 2027: powers that go on working while the unit stands, or depend on the board ──
        add("p1_068", "Coroinha do Sino",            "CLERIC",  1, 0, 3, 2, "Common", "DEATHRATTLE_HEAL_2");
        add("p1_069", "Menestrel de Taverna",        "ARCHER",  1, 2, 3, 0, "Common", "VERSE_GROW_1");
        add("p1_070", "Escudeira de Espinhos",       "WARRIOR", 2, 2, 4, 0, "Common", "TAUNT", "THORNS_2");
        add("p1_071", "Besteiro Atravessador",       "ARCHER",  3, 5, 4, 0, "Common", "TRAMPLE");
        add("p1_072", "Colheita Farta",              "SPELL",   3, 0, 0, 0, "Common", "SPELL_REFILL_4", "SPELL_ARMOR_3");
        add("p1_073", "Lição de Humildade",          "SPELL",   4, 0, 0, 0, "Common", "SPELL_HUMBLE");
        add("p1_074", "Viúva Vingadora",             "WARRIOR", 5, 5, 6, 0, "Rare", "AVENGE_2");
        add("p1_075", "Cardeal do Dízimo",           "CLERIC",  5, 0, 7, 5, "Rare", "HEAL_SPARK_2");
        add("p1_076", "Ceifeira dos Campos",         "WARRIOR", 6, 7, 8, 0, "Rare", "CLEAVE");
        add("p1_077", "Guardiã das Mil Velas",       "CLERIC",  7, 0, 10, 7, "Epic", "TURN_HEAL_ALL_2");
        add("p1_078", "Falcoeira Real",              "ARCHER",  7, 7, 7, 0, "Epic", "TURN_STRIKE_3");
        add("p1_079", "Porta-Estandarte Dourado",    "WARRIOR", 8, 8, 8, 0, "Epic", "BATTLECRY_BUFF_ALLIES_1", "BATTLECRY_LEGION_1");
        add("p1_080", "Balança da Justiça",          "SPELL",   9, 0, 0, 0, "Legendary", "SPELL_JUDGE_5", "SPELL_DRAW_2", "SPELL_ARMOR_2");
        add("p1_081", "Maestrina das Tormentas",     "ARCHER",  9, 10, 10, 0, "Legendary", "VERSE_DAMAGE_ALL_2");
        add("p1_082", "Hino dos Imortais",           "SPELL",   10, 0, 0, 0, "Legendary", "SPELL_RALLY_2", "SPELL_REBORN_4", "SPELL_READY", "SPELL_DRAW_2");
        add("p1_083", "Coração de Leão",             "SPELL",   3, 0, 0, 0, "Common", "SPELL_VALOR");
        add("p2_068", "Cultista Voluntária",         "ARCHER",  1, 2, 2, 0, "Common", "DEATHRATTLE_BUFF_1");
        add("p2_069", "Envenenadora do Poço",        "ARCHER",  2, 2, 3, 0, "Common", "POISON");
        add("p2_070", "Faca Ritual",                 "SPELL",   2, 0, 0, 0, "Common", "SPELL_SACRIFICE");
        add("p2_071", "Boticária das Sanguessugas",  "CLERIC",  3, 0, 4, 3, "Common", "BATTLECRY_SIPHON_2");
        add("p2_072", "Verdugo de Farpas",           "WARRIOR", 4, 4, 6, 0, "Common", "THORNS_3");
        add("p2_073", "Corrente de Almas",           "SPELL",   4, 0, 0, 0, "Common", "SPELL_CHAIN_6");
        add("p2_074", "Flautista dos Ratos",         "ARCHER",  5, 5, 6, 0, "Rare", "VERSE_STRIKE_2");
        add("p2_075", "Glutão do Calabouço",         "WARRIOR", 6, 6, 6, 0, "Rare", "TURN_GROW_2");
        add("p2_076", "Astrônomo Cego",              "CLERIC",  6, 0, 7, 6, "Rare", "TURN_DRAW_1");
        add("p2_077", "Maldição do Silêncio",        "SPELL",   7, 0, 0, 0, "Epic", "SPELL_SILENCE_ALL", "SPELL_DAMAGE_ALL_4");
        add("p2_078", "Colosso de Cadáveres",        "WARRIOR", 8, 8, 9, 0, "Epic", "TAUNT", "BATTLECRY_AVENGER_1");
        add("p2_079", "Sereia do Fosso",             "ARCHER",  8, 8, 9, 0, "Epic", "BATTLECRY_BOUNCE");
        add("p2_080", "Hipnotista do Conclave",      "CLERIC",  9, 0, 9, 8, "Legendary", "BATTLECRY_SILENCE", "BATTLECRY_SIPHON_4");
        add("p2_081", "Tirano do Abismo",            "WARRIOR", 10, 11, 9, 0, "Legendary", "CLEAVE", "TRAMPLE", "TURN_GROW_2");
        add("p2_082", "Réquiem dos Caídos",          "SPELL",   10, 0, 0, 0, "Legendary", "SPELL_RECKON_8", "SPELL_RAISE_1", "SPELL_DRAW_1");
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
        return fresh(cardId, turnCount);
    }

    /** The same, for the rules, which bring cards into play (tokens) or back to a hand (bounce). */
    static Card fresh(String cardId, int turnCount) {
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

    /** The printed cost of a card, whatever it was paid. */
    static int costOf(Card card) {
        CardDef def = CATALOG.get(card.getCardId());
        return def == null ? card.getMana() : def.mana();
    }

    /** Every card, in the order of their ids. */
    public List<CardDef> all() {
        return CATALOG.values().stream().sorted(Comparator.comparing(CardDef::id)).toList();
    }

    /** A token: brought into play by a spell or a power, never chosen for a deck. */
    public static boolean isToken(String cardId) {
        return cardId != null && cardId.matches("p[12]_t\\d+");
    }

    /** What a player can put in a deck: the light cards, and the dark ones added on 1 January 2027, which both sides share. */
    public boolean isPlayable(String cardId) {
        if (!exists(cardId) || isToken(cardId)) return false;
        return cardId.startsWith("p1_") || Integer.parseInt(cardId.substring(3)) >= FIRST_SHARED;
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
