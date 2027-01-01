package com.neverlucky.login.cosmetics;

import com.neverlucky.login.cosmetics.CosmeticItem.Origin;
import com.neverlucky.login.model.Hero;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Every cosmetic there is. Kept in code, like the cards: the ids are stable and stored in the
 * database, so an id is never reused or renamed; an item that leaves the shop gets active=false.
 *
 * Prices are a first proposal (the owner sets the final ones): simple items R$ 4,90–9,90, skins and
 * boards R$ 14,90–24,90. The number in dollars is the same as the one in reais. Founder and supporter items cost nothing alone: they come with their pack.
 * The look of each one is drawn by the front (styles/cosmetics.css) from the existing stone and
 * pixel art.
 *
 * None of these is read by the rules of a match. The deck slots are not cosmetics, but they are sold
 * and kept the same way: owning one only lets the account save more decks.
 *
 * Card backs are gone: the game never shows the back of a card, so they sold nothing anyone would
 * see. Their ids stay at the end of the list, out of the shop and never worn (see
 * CosmeticItem.wearable), because accounts and orders already name them.
 */
@Component
public class CosmeticCatalog {

    private static final List<CosmeticItem> ITEMS = List.of(
            // Card frames: the border of every card of the owner, in the hand and on the field
            item("frame_bronze", CosmeticType.CARD_FRAME, "Moldura de Bronze", "Bronze Frame",
                    "Bronze batido a martelo, com rebites.", "Hammered bronze with rivets.",
                    "COMMON", 690, 690, Origin.SHOP, null),
            item("frame_obsidiana", CosmeticType.CARD_FRAME, "Moldura de Obsidiana", "Obsidian Frame",
                    "Pedra vulcânica polida, com brilho roxo.", "Polished volcanic glass with a purple shine.",
                    "EPIC", 990, 990, Origin.SHOP, null),
            item("frame_solar", CosmeticType.CARD_FRAME, "Moldura Solar", "Solar Frame",
                    "Ouro polido com um reflexo que percorre a borda.", "Polished gold with a gleam that runs along the rim.",
                    "LEGENDARY", 990, 990, Origin.SHOP, null),
            item("frame_fundador", CosmeticType.CARD_FRAME, "Moldura do Fundador", "Founder's Frame",
                    "Ouro velho com o selo dos primeiros.", "Old gold with the seal of the first ones.",
                    "LEGENDARY", 0, 0, Origin.FOUNDER, null),

            item("frame_inverno", CosmeticType.CARD_FRAME, "Moldura do Inverno", "Winter Frame",
                    "Cristais rompendo os cantos e um floco de neve que não para de girar.", "Crystals breaking through the corners and a snowflake that never stops turning.",
                    "RARE", 790, 790, Origin.SHOP, null),
            item("frame_astral", CosmeticType.CARD_FRAME, "Moldura Astral", "Astral Frame",
                    "A carta no centro das órbitas, com um planeta de anéis no alto.", "The card at the centre of the orbits, a ringed planet on top.",
                    "LEGENDARY", 990, 990, Origin.SHOP, null),
            item("frame_esmeralda", CosmeticType.CARD_FRAME, "Moldura Esmeralda", "Emerald Frame",
                    "Madeira viva que termina em galhada, com uma esmeralda no meio.", "Living wood that ends in antlers, an emerald between them.",
                    "LEGENDARY", 990, 990, Origin.SHOP, null),

            // Hero skins: the same portrait in another palette
            item("skin_guerreiro_inverno", CosmeticType.HERO_SKIN, "Godofredo do Inverno", "Winter Godofredo",
                    "A mesma panela na cabeça, agora congelada, e o escudo virou gelo.", "The same pot on his head, now frozen solid, and the shield turned to ice.",
                    "RARE", 1490, 1490, Origin.SHOP, Hero.WARRIOR),
            item("skin_mago_sombra", CosmeticType.HERO_SKIN, "Zebedelfo das Sombras", "Shadow Zebedelfo",
                    "O fogo apagou e a sombra saiu do capuz: chifres, um olho a mais e barba de fumaça.",
                    "The fire went out and the shadow came out of the hood: horns, one eye too many and a beard of smoke.",
                    "RARE", 1490, 1490, Origin.SHOP, Hero.MAGE),
            item("skin_arqueiro_ouro", CosmeticType.HERO_SKIN, "Robinaldo Dourado", "Golden Robinaldo",
                    "Louros, asas de ouro e capa carmim. A mira continua igual.", "Laurels, golden wings and a crimson cape. Aims the same.",
                    "RARE", 1490, 1490, Origin.SHOP, Hero.ARCHER),
            // Legendary skins: a portrait drawn of their own (retrato-*-solar and the others), and a glow in the match
            item("skin_guerreiro_solar", CosmeticType.HERO_SKIN, "Godofredo, Paladino Solar", "Godofredo, Solar Paladin",
                    "Armadura dourada, sobreveste branca e o sol gravado na panela. A espada brilha sozinha.",
                    "Golden plate, a white surcoat and the sun engraved on the pot. The sword shines on its own.",
                    "LEGENDARY", 2490, 2490, Origin.SHOP, Hero.WARRIOR),
            item("skin_mago_astral", CosmeticType.HERO_SKIN, "Zebedelfo Astral", "Astral Zebedelfo",
                    "Uma nebulosa no capuz, a lua em cima dele e um céu inteiro girando atrás.",
                    "A nebula in the hood, the moon on top of it and a whole sky turning behind.",
                    "LEGENDARY", 2490, 2490, Origin.SHOP, Hero.MAGE),
            item("skin_arqueiro_esmeralda", CosmeticType.HERO_SKIN, "Robinaldo, Lorde Esmeralda", "Robinaldo, Emerald Lord",
                    "Galhada viva, armadura de folhas e uma árvore de luz crescendo atrás dele. O bosque foi junto para a guerra.",
                    "Living antlers, an armour of leaves and a tree of light growing behind him. The grove came along to the war.",
                    "LEGENDARY", 2490, 2490, Origin.SHOP, Hero.ARCHER),

            // Hero weapons: a giant one in the place of the hero's own. Sold one by one, at a small price of their
            // rarity (4,90, 7,90 and 9,90), and in no set nor pack
            item("weapon_guerreiro_lava", CosmeticType.HERO_WEAPON, "Espadão Coração de Lava", "Lavaheart Greatsword",
                    "Uma lâmina de pedra negra rachada por dentro, com lava viva nas fissuras. Pulsa no ritmo da respiração do Godofredo, e o escudo junto.",
                    "A blade of black stone cracked from within, with living lava in the fissures. It pulses with Godofredo's breath, and so does the shield.",
                    "EPIC", 490, 490, Origin.SHOP, Hero.WARRIOR),
            item("weapon_guerreiro_juizo", CosmeticType.HERO_WEAPON, "Martelo Juízo de Pedra Negra", "Blackstone Judgement Hammer",
                    "Um bloco de pedra de calabouço com um núcleo de fogo preso no centro. O escudo é talhado da mesma rocha.",
                    "A block of dungeon stone with a core of fire trapped in its middle. The shield is carved from the same rock.",
                    "LEGENDARY", 790, 790, Origin.SHOP, Hero.WARRIOR),
            item("weapon_guerreiro_amanhecer", CosmeticType.HERO_WEAPON, "Lâmina do Amanhecer Eterno", "Blade of the Everlasting Dawn",
                    "Ouro e luz sólida numa lâmina que amanhece. Raios escapam da guarda e do escudo como um sol nascendo.",
                    "Gold and solid light in a blade that dawns. Rays break from the guard and the shield like a rising sun.",
                    "MYTHIC", 990, 990, Origin.SHOP, Hero.WARRIOR),
            item("weapon_mago_abismo", CosmeticType.HERO_WEAPON, "Cajado Cristal do Abismo", "Abyssal Crystal Staff",
                    "Um cristal roxo do tamanho da cabeça do Zebedelfo, preso por garras de ferro. Pulsa como um coração.",
                    "A purple crystal the size of Zebedelph's head, held in iron claws. It beats like a heart.",
                    "EPIC", 490, 490, Origin.SHOP, Hero.MAGE),
            item("weapon_mago_alma", CosmeticType.HERO_WEAPON, "Cajado da Alma Presa", "Staff of the Bound Soul",
                    "Ossos retorcidos segurando um crânio oco, e dentro dele uma alma verde que nunca para de tentar sair.",
                    "Twisted bones holding a hollow skull, and inside it a green soul that never stops trying to get out.",
                    "LEGENDARY", 790, 790, Origin.SHOP, Hero.MAGE),
            item("weapon_mago_tempestade", CosmeticType.HERO_WEAPON, "Cajado Fúria da Tempestade", "Stormfury Staff",
                    "Uma esfera de tempestade contida entre garras de metal, soltando raios que estalam no ar do calabouço.",
                    "A sphere of storm held between metal claws, throwing bolts that crackle in the dungeon air.",
                    "MYTHIC", 990, 990, Origin.SHOP, Hero.MAGE),
            item("weapon_arqueiro_chifre", CosmeticType.HERO_WEAPON, "Arco Chifre Flamejante", "Flaming Horn Bow",
                    "Dois chifres de fera colossal unidos por couro, com corda de fogo vivo. A flecha já sai pegando fogo.",
                    "Two horns of a colossal beast bound with leather, and a string of living fire. The arrow leaves already burning.",
                    "EPIC", 490, 490, Origin.SHOP, Hero.ARCHER),
            item("weapon_arqueiro_muralhas", CosmeticType.HERO_WEAPON, "Besta Domadora de Muralhas", "Wallbreaker Crossbow",
                    "Uma besta de cerco com braços de madeira reforçada, engrenagens de ferro e um virote do tamanho de uma lança.",
                    "A siege crossbow with arms of banded wood, iron gears and a bolt the size of a lance.",
                    "LEGENDARY", 790, 790, Origin.SHOP, Hero.ARCHER),
            item("weapon_arqueiro_aurora", CosmeticType.HERO_WEAPON, "Arco Aurora Glacial", "Glacial Aurora Bow",
                    "Lâminas de gelo eterno em forma de arco, com uma aurora dançando entre as pontas. Cada flecha deixa um rastro de neve.",
                    "Blades of everlasting ice in the shape of a bow, with an aurora dancing between the tips. Each arrow leaves a trail of snow.",
                    "MYTHIC", 990, 990, Origin.SHOP, Hero.ARCHER),

            // Boards: the owner's half of the field
            item("board_cripta", CosmeticType.BOARD, "Cripta Azul", "Blue Crypt",
                    "Gelo rachado de luz, cristais gigantes e a aurora atrás dos pingentes.", "Ice cracked with light, giant crystals and the aurora behind the icicles.",
                    "EPIC", 1990, 1990, Origin.SHOP, null),
            item("board_forja", CosmeticType.BOARD, "Forja Acesa", "Lit Forge",
                    "Um rio de lava corre sob o ferro, e a fornalha nunca apaga.", "A river of lava runs under the iron, and the furnace never goes out.",
                    "LEGENDARY", 2490, 2490, Origin.SHOP, null),

            item("board_sombras", CosmeticType.BOARD, "Santuário das Sombras", "Shrine of Shadows",
                    "Runas que giram, tentáculos no chão e um olho enorme na parede. Ele pisca.", "Turning runes, tentacles in the floor and a huge eye on the wall. It blinks.",
                    "EPIC", 1990, 1990, Origin.SHOP, null),
            item("board_tesouro", CosmeticType.BOARD, "Câmara do Tesouro", "Treasure Vault",
                    "Moedas até o rodapé. Ninguém pergunta de quem eram.", "Coins up to the skirting. Nobody asks whose they were.",
                    "EPIC", 1990, 1990, Origin.SHOP, null),
            item("board_solar", CosmeticType.BOARD, "Templo do Sol", "Temple of the Sun",
                    "Um sol de mosaico gira no chão, outro flutua na coluna e o vitral acende tudo.", "A mosaic sun turns on the floor, another floats on its column and the great window lights it all.",
                    "LEGENDARY", 2490, 2490, Origin.SHOP, null),
            item("board_astral", CosmeticType.BOARD, "Observatório Astral", "Astral Observatory",
                    "A parede caiu e atrás dela havia um céu. Planetas em órbita e esferas de ouro girando.", "The wall fell and there was a sky behind it. Planets in orbit and golden spheres turning.",
                    "LEGENDARY", 2490, 2490, Origin.SHOP, null),
            item("board_esmeralda", CosmeticType.BOARD, "Bosque Esmeralda", "Emerald Grove",
                    "A árvore mais velha do mundo, seiva de luz nas raízes e cogumelos gigantes.", "The oldest tree in the world, sap of light in the roots and giant mushrooms.",
                    "LEGENDARY", 2490, 2490, Origin.SHOP, null),

            // Titles: under the name of the hero
            item("title_sem_sorte", CosmeticType.TITLE, "Sem Sorte Nenhuma", "Not Lucky At All",
                    "Nem precisa.", "No need for it.",
                    "COMMON", 490, 490, Origin.SHOP, null),
            item("title_implacavel", CosmeticType.TITLE, "O Implacável", "The Relentless",
                    "Para quem não devolve o turno sem atacar.", "For those who never pass a turn without attacking.",
                    "RARE", 490, 490, Origin.SHOP, null),

            // Badges: beside the name of the hero
            item("badge_fundador", CosmeticType.BADGE, "Selo do Fundador", "Founder Seal",
                    "Esteve aqui no começo.", "Was here at the start.",
                    "LEGENDARY", 0, 0, Origin.FOUNDER, null),
            item("badge_apoiador", CosmeticType.BADGE, "Selo de Apoiador", "Supporter Seal",
                    "Mantém as tochas acesas.", "Keeps the torches lit.",
                    "EPIC", 0, 0, Origin.SUPPORTER, null),

            // Emotes: what the hero does on the field when the player asks (holograms/dances.js). The free ones are everyone's
            item("emote_aceno", CosmeticType.EMOTE, "Aceno", "Wave",
                    "Um aceno de quem já chegou.", "A wave from someone who has arrived.",
                    "COMMON", 0, 0, Origin.FREE, null),
            item("emote_aplauso", CosmeticType.EMOTE, "Aplauso", "Applause",
                    "Três palmas secas. Pode ser elogio.", "Three dry claps. It may be praise.",
                    "COMMON", 0, 0, Origin.FREE, null),
            item("emote_reverencia", CosmeticType.EMOTE, "Reverência", "Bow",
                    "Cabeça baixa, olho no rival.", "Head down, eyes on the rival.",
                    "COMMON", 0, 0, Origin.FREE, null),
            item("emote_marcha", CosmeticType.EMOTE, "Marcha de Guerra", "War March",
                    "Joelho alto, passo pesado, tambor no chão.", "High knees, heavy steps, drums in the ground.",
                    "RARE", 690, 690, Origin.SHOP, null),
            item("emote_gargalhada", CosmeticType.EMOTE, "Gargalhada Sombria", "Dark Laughter",
                    "O corpo inteiro ri. Ninguém mais.", "The whole body laughs. Nobody else does.",
                    "RARE", 690, 690, Origin.SHOP, null),
            item("emote_provocacao", CosmeticType.EMOTE, "Vem Buscar", "Come and Get It",
                    "Chama com as duas mãos e bate no peito.", "Beckons with both hands and pounds the chest.",
                    "RARE", 690, 690, Origin.SHOP, null),
            item("emote_moedas", CosmeticType.EMOTE, "Chuva de Moedas", "Coin Rain",
                    "Joga para o alto o que não precisa de sorte.", "Throws up what needs no luck.",
                    "RARE", 690, 690, Origin.SHOP, null),
            item("emote_ossos", CosmeticType.EMOTE, "Dança dos Ossos", "Bone Dance",
                    "Cotovelos e joelhos para lados que não deviam.", "Elbows and knees going where they should not.",
                    "EPIC", 990, 990, Origin.SHOP, null),
            item("emote_fogo", CosmeticType.EMOTE, "Dança do Fogo", "Fire Dance",
                    "Agachado, chutando brasas para os dois lados.", "Squatting, kicking embers to both sides.",
                    "EPIC", 990, 990, Origin.SHOP, null),
            item("emote_redemoinho", CosmeticType.EMOTE, "Redemoinho", "Whirlwind",
                    "Braços abertos e três voltas com o vento junto.", "Arms wide, three turns, and the wind follows.",
                    "EPIC", 990, 990, Origin.SHOP, null),
            item("emote_gelo", CosmeticType.EMOTE, "Passo do Inverno", "Winter Step",
                    "Desliza de um pé para o outro sobre o gelo.", "Glides from foot to foot over the ice.",
                    "EPIC", 990, 990, Origin.SHOP, null),
            item("emote_ritual", CosmeticType.EMOTE, "Ritual da Lua", "Moon Ritual",
                    "Sai do chão devagar, com a lua aberta atrás.", "Leaves the ground slowly, the moon open behind.",
                    "LEGENDARY", 1490, 1490, Origin.SHOP, null),
            item("emote_campeao", CosmeticType.EMOTE, "Volta do Campeão", "Champion's Lap",
                    "Corre, salta, cai de punho no chão e levanta em luz.", "Runs, leaps, lands fist first and rises in light.",
                    "LEGENDARY", 1490, 1490, Origin.SHOP, null),

            // Supporter items of the month (SupporterService.MONTHLY): kept forever once given
            item("title_lanterna", CosmeticType.TITLE, "Guardião da Lanterna", "Lantern Keeper",
                    "A luz que os apoiadores deixam acesa no corredor.", "The light supporters leave on in the hallway.",
                    "EPIC", 0, 0, Origin.SUPPORTER, null),
            item("frame_lanterna", CosmeticType.CARD_FRAME, "Moldura da Lanterna", "Lantern Frame",
                    "Latão quente, com a chama no canto.", "Warm brass, the flame in the corner.",
                    "EPIC", 0, 0, Origin.SUPPORTER, null),
            item("board_lanterna", CosmeticType.BOARD, "Corredor das Lanternas", "Hall of Lanterns",
                    "Lanternas balançam no teto e desenham estrelas no chão.", "Lanterns sway overhead and draw stars on the floor.",
                    "EPIC", 0, 0, Origin.SUPPORTER, null),

            // Season 1 pass, "Cinzas" (SeasonTrack): free track
            item("title_cinzas", CosmeticType.TITLE, "Caminhante das Cinzas", "Ash Walker",
                    "Jogou a Temporada das Cinzas.", "Played the Season of Ashes.",
                    "COMMON", 0, 0, Origin.PASS, null),
            item("title_aticador", CosmeticType.TITLE, "Atiçador de Brasas", "Ember Stoker",
                    "Mexe na brasa até ela pegar.", "Pokes the embers until they catch.",
                    "COMMON", 0, 0, Origin.PASS, null),
            item("frame_ferro_velho", CosmeticType.CARD_FRAME, "Moldura de Ferro Velho", "Old Iron Frame",
                    "Grade, correntes e um cadeado. Ninguém lembra da chave.", "Spikes, chains and a padlock. Nobody remembers the key.",
                    "RARE", 0, 0, Origin.PASS, null),
            item("badge_cinzas", CosmeticType.BADGE, "Selo da 1ª Temporada", "Season 1 Seal",
                    "Chegou ao fim da Temporada das Cinzas.", "Reached the end of the Season of Ashes.",
                    "EPIC", 0, 0, Origin.PASS, null),
            // Season 1 pass: paid track (looks only)
            item("badge_passe_cinzas", CosmeticType.BADGE, "Selo do Passe das Cinzas", "Ash Pass Seal",
                    "Apoiou a Temporada das Cinzas.", "Backed the Season of Ashes.",
                    "RARE", 0, 0, Origin.PASS, null),
            item("frame_cinzas", CosmeticType.CARD_FRAME, "Moldura Incandescente", "Smoldering Frame",
                    "A borda pegou fogo e ninguém apagou.", "The rim caught fire and nobody put it out.",
                    "EPIC", 0, 0, Origin.PASS, null),
            item("skin_guerreiro_cinzas", CosmeticType.HERO_SKIN, "Godofredo das Cinzas", "Ashen Godofredo",
                    "A panela agora é de ferro fundido, e o escudo racha em brasa.", "The pot is cast iron now, and the shield cracks with embers.",
                    "EPIC", 0, 0, Origin.PASS, Hero.WARRIOR),
            item("title_mestre_cinzas", CosmeticType.TITLE, "Mestre das Cinzas", "Master of Ashes",
                    "Da brasa ao pó, sem sorte nenhuma.", "From ember to dust, no luck at all.",
                    "EPIC", 0, 0, Origin.PASS, null),
            item("skin_mago_cinzas", CosmeticType.HERO_SKIN, "Zebedelfo das Cinzas", "Ashen Zebedelfo",
                    "A barba pegou fogo e ele gostou.", "His beard caught fire and he liked it.",
                    "EPIC", 0, 0, Origin.PASS, Hero.MAGE),
            item("board_salao_cinzas", CosmeticType.BOARD, "Salão das Cinzas", "Hall of Ashes",
                    "A cidade arde atrás das janelas, e a brasa anda pelo chão.", "The city burns behind the windows, and the embers walk across the floor.",
                    "LEGENDARY", 0, 0, Origin.PASS, null),
            item("skin_arqueiro_cinzas", CosmeticType.HERO_SKIN, "Robinaldo das Cinzas", "Ashen Robinaldo",
                    "Flechas com ponta de brasa (só na aparência).", "Ember-tipped arrows (in looks only).",
                    "EPIC", 0, 0, Origin.PASS, Hero.ARCHER),
            item("frame_coroa_cinzas", CosmeticType.CARD_FRAME, "Coroa de Cinzas", "Crown of Ashes",
                    "Coroa de rubi e manto carmim sobre osso. De quem fechou a temporada no passe.",
                    "A ruby crown and a crimson mantle over bone. For those who finished the pass.",
                    "LEGENDARY", 0, 0, Origin.PASS, null),

            // More places to save a deck (PresetService.EXTRA_SLOTS): bought once each, and both add up
            item("slots_deck_3", CosmeticType.DECK_SLOTS, "+3 Espaços de Deck", "+3 Deck Slots",
                    "Três espaços a mais para guardar decks na conta, para sempre.", "Three more places to keep decks in the account, for good.",
                    "RARE", 990, 990, Origin.SHOP, null),
            item("slots_deck_6", CosmeticType.DECK_SLOTS, "+6 Espaços de Deck", "+6 Deck Slots",
                    "Seis espaços a mais para guardar decks na conta, para sempre.", "Six more places to keep decks in the account, for good.",
                    "EPIC", 1490, 1490, Origin.SHOP, null),

            // Retired: card backs. Kept only so the ids already stored still mean something.
            retired("back_brasa", "Verso de Brasa", "Ember Back", "RARE", 490, 490, Origin.SHOP),
            retired("back_musgo", "Verso de Musgo", "Moss Back", "COMMON", 490, 490, Origin.SHOP),
            retired("back_real", "Verso Real", "Royal Back", "EPIC", 990, 990, Origin.SHOP),
            retired("back_astral", "Verso Astral", "Astral Back", "LEGENDARY", 990, 990, Origin.SHOP),
            retired("back_fundador", "Verso do Fundador", "Founder's Back", "LEGENDARY", 0, 0, Origin.FOUNDER),
            retired("back_lanterna", "Verso da Lanterna", "Lantern Back", "EPIC", 0, 0, Origin.SUPPORTER),
            retired("back_cinzas", "Verso de Cinzas", "Ash Back", "COMMON", 0, 0, Origin.PASS),
            retired("back_coroa_cinzas", "Coroa de Cinzas (verso)", "Crown of Ashes (back)", "LEGENDARY", 0, 0, Origin.PASS)
    );

    private static final Map<String, CosmeticItem> BY_ID = new LinkedHashMap<>();
    static {
        for (CosmeticItem item : ITEMS) {
            if (BY_ID.put(item.id(), item) != null) throw new IllegalStateException("Duplicate cosmetic " + item.id());
        }
    }

    private static CosmeticItem item(String id, CosmeticType type, String namePt, String nameEn,
                                     String descriptionPt, String descriptionEn, String rarity,
                                     int brl, int usd, Origin origin, Hero hero) {
        return new CosmeticItem(id, type, namePt, nameEn, descriptionPt, descriptionEn, rarity, brl, usd, true, origin, hero);
    }

    /** A card back that left the game: not sold, not listed, not worn. */
    private static CosmeticItem retired(String id, String namePt, String nameEn, String rarity, int brl, int usd, Origin origin) {
        return new CosmeticItem(id, CosmeticType.CARD_BACK, namePt, nameEn, "", "", rarity, brl, usd, false, origin, null);
    }

    public List<CosmeticItem> all() {
        return ITEMS;
    }

    public Optional<CosmeticItem> find(String id) {
        return Optional.ofNullable(id == null ? null : BY_ID.get(id));
    }
}
