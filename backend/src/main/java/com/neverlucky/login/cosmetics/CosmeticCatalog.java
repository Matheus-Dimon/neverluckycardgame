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
 * boards R$ 14,90–24,90. Founder and supporter items cost nothing alone: they come with their pack.
 * The look of each one is drawn by the front (styles/cosmetics.css) from the existing stone and
 * pixel art.
 *
 * None of these is read by the rules of a match.
 */
@Component
public class CosmeticCatalog {

    private static final List<CosmeticItem> ITEMS = List.of(
            // Card backs: seen on both decks and on the opponent's hand
            item("back_brasa", CosmeticType.CARD_BACK, "Verso de Brasa", "Ember Back",
                    "Pedra rachada com brasa acesa por baixo.", "Cracked stone with embers glowing beneath.",
                    "RARE", 490, 99, Origin.SHOP, null),
            item("back_musgo", CosmeticType.CARD_BACK, "Verso de Musgo", "Moss Back",
                    "Pedra antiga tomada pelo musgo do calabouço.", "Old stone taken over by dungeon moss.",
                    "COMMON", 490, 99, Origin.SHOP, null),
            item("back_real", CosmeticType.CARD_BACK, "Verso Real", "Royal Back",
                    "Ouro velho sobre pedra escura, com a coroa ao centro.", "Old gold on dark stone, the crown in the middle.",
                    "EPIC", 990, 199, Origin.SHOP, null),
            item("back_fundador", CosmeticType.CARD_BACK, "Verso do Fundador", "Founder's Back",
                    "De quem acreditou no calabouço antes de todo mundo.", "For those who believed in the dungeon before anyone else.",
                    "LEGENDARY", 0, 0, Origin.FOUNDER, null),

            // Card frames: the border of every card of the owner, in the hand and on the field
            item("frame_bronze", CosmeticType.CARD_FRAME, "Moldura de Bronze", "Bronze Frame",
                    "Bronze batido a martelo, com rebites.", "Hammered bronze with rivets.",
                    "COMMON", 690, 149, Origin.SHOP, null),
            item("frame_obsidiana", CosmeticType.CARD_FRAME, "Moldura de Obsidiana", "Obsidian Frame",
                    "Pedra vulcânica polida, com brilho roxo.", "Polished volcanic glass with a purple shine.",
                    "EPIC", 990, 199, Origin.SHOP, null),
            item("frame_fundador", CosmeticType.CARD_FRAME, "Moldura do Fundador", "Founder's Frame",
                    "Ouro velho com o selo dos primeiros.", "Old gold with the seal of the first ones.",
                    "LEGENDARY", 0, 0, Origin.FOUNDER, null),

            // Hero skins: the same portrait in another palette
            item("skin_guerreiro_inverno", CosmeticType.HERO_SKIN, "Godofredo do Inverno", "Winter Godofredo",
                    "A mesma panela na cabeça, agora congelada.", "The same pot on his head, now frozen solid.",
                    "RARE", 1490, 299, Origin.SHOP, Hero.WARRIOR),
            item("skin_mago_sombra", CosmeticType.HERO_SKIN, "Zebedelfo das Sombras", "Shadow Zebedelfo",
                    "A barba apagou. Por enquanto.", "The beard went out. For now.",
                    "RARE", 1490, 299, Origin.SHOP, Hero.MAGE),
            item("skin_arqueiro_ouro", CosmeticType.HERO_SKIN, "Robinaldo Dourado", "Golden Robinaldo",
                    "Banhado a ouro, mira igual.", "Gold-plated, aims the same.",
                    "RARE", 1490, 299, Origin.SHOP, Hero.ARCHER),

            // Boards: the owner's half of the field
            item("board_cripta", CosmeticType.BOARD, "Cripta Azul", "Blue Crypt",
                    "Lajes frias e tochas de chama azul.", "Cold slabs and blue-flamed torches.",
                    "EPIC", 1990, 399, Origin.SHOP, null),
            item("board_forja", CosmeticType.BOARD, "Forja Acesa", "Lit Forge",
                    "Chão de ferro quente e fagulhas no ar.", "Hot iron floor and sparks in the air.",
                    "LEGENDARY", 2490, 499, Origin.SHOP, null),

            // Titles: under the name of the hero
            item("title_sem_sorte", CosmeticType.TITLE, "Sem Sorte Nenhuma", "Not Lucky At All",
                    "Nem precisa.", "No need for it.",
                    "COMMON", 490, 99, Origin.SHOP, null),
            item("title_implacavel", CosmeticType.TITLE, "O Implacável", "The Relentless",
                    "Para quem não devolve o turno sem atacar.", "For those who never pass a turn without attacking.",
                    "RARE", 490, 99, Origin.SHOP, null),

            // Badges: beside the name of the hero
            item("badge_fundador", CosmeticType.BADGE, "Selo do Fundador", "Founder Seal",
                    "Esteve aqui no começo.", "Was here at the start.",
                    "LEGENDARY", 0, 0, Origin.FOUNDER, null),
            item("badge_apoiador", CosmeticType.BADGE, "Selo de Apoiador", "Supporter Seal",
                    "Mantém as tochas acesas.", "Keeps the torches lit.",
                    "EPIC", 0, 0, Origin.SUPPORTER, null)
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

    public List<CosmeticItem> all() {
        return ITEMS;
    }

    public Optional<CosmeticItem> find(String id) {
        return Optional.ofNullable(id == null ? null : BY_ID.get(id));
    }
}
