package com.neverlucky.login.service;

import com.neverlucky.login.dto.PresetRequest;
import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

/** The ranked bots play the decks saved in the owner's test account, as they are at each match. */
@SpringBootTest(properties = "admin.test-account.username=bot_deck_owner")
class BotDecksTest {

    private static final List<String> PASSIVES = List.of("passive_hp_boost", "passive_atk_boost", "passive_mana_regen");
    private static final List<String> POWERS = List.of("p1_fireblast", "p1_armor", "p1_draw");
    private static final List<String> DECK = IntStream.rangeClosed(1, 15).mapToObj(i -> String.format("p1_%03d", i)).toList();
    private static final List<String> OTHER_DECK = IntStream.rangeClosed(2, 17).mapToObj(i -> String.format("p1_%03d", i)).toList();

    @Autowired private BotService bots;
    @Autowired private PresetService presets;
    @Autowired private UserRepository users;

    @Test
    void theBotsWearAMatchingSetOfTheirHeroDrawnForEachMatch() {
        for (String bot : BotService.ROSTER.keySet()) {
            Set<Map<String, String>> seen = new HashSet<>();
            for (long game = 1; game <= 60; game++) {
                Hero hero = bots.setupFor(bot, game, null).hero();
                Map<String, String> look = bots.lookFor(bot, game, hero);
                assertThat(look).containsOnlyKeys("HERO_SKIN:" + hero, "CARD_FRAME", "BOARD");
                assertThat(bots.lookFor(bot, game, hero)).as("the same match, the same look").isEqualTo(look);
                seen.add(look);
            }
            assertThat(seen).as("every set of the hero of %s comes up", bot).hasSize(3);
        }
    }

    @Test
    void noBotPlaysTheHeroOfWhoItFacesNotEvenWithTheOwnersDecks() {
        neverTheSameHero();

        User owner = users.findByUsername("bot_deck_owner");
        if (owner == null) {
            owner = new User();
            owner.setUsername("bot_deck_owner");
            owner.setPassword("unused");
            owner = users.save(owner);
        }
        presets.save(owner.getId(), 1, new PresetRequest("Mago", Hero.MAGE, PASSIVES, DECK, POWERS));
        neverTheSameHero(); // the only deck there is the mage's: who plays the mage faces one of BotBrain's
        presets.save(owner.getId(), 2, new PresetRequest("Guerreiro", Hero.WARRIOR, PASSIVES, DECK, POWERS));
        neverTheSameHero();
        presets.delete(owner.getId(), 1);
        presets.delete(owner.getId(), 2);
    }

    private void neverTheSameHero() {
        for (String bot : BotService.ROSTER.keySet())
            for (Hero rival : Hero.values())
                for (long game = 1; game <= 20; game++) {
                    BotBrain.Setup setup = bots.setupFor(bot, game, rival);
                    assertThat(setup.hero()).as("%s against %s", bot, rival).isNotNull().isNotEqualTo(rival);
                    assertThat(bots.setupFor(bot, game, rival)).as("every step of the setup agrees").isEqualTo(setup);
                }
    }

    @Test
    void theBotsPlayTheOwnersDecksAndFollowItsChanges() {
        // No owner yet: BotBrain's decks
        assertThat(bots.setupFor("Bot Morgana", 7L, null)).isEqualTo(BotBrain.setup(Hero.MAGE, BotBrain.Style.of(7L)));

        User owner = users.findByUsername("bot_deck_owner");
        if (owner == null) {
            owner = new User();
            owner.setUsername("bot_deck_owner");
            owner.setPassword("unused");
            owner = users.save(owner);
        }
        Long id = owner.getId();
        presets.save(id, 1, new PresetRequest("Mago", Hero.MAGE, PASSIVES, DECK, POWERS));

        BotBrain.Setup mage = bots.setupFor("Bot Morgana", 7L, null);
        assertThat(mage.hero()).isEqualTo(Hero.MAGE);
        assertThat(mage.deck()).isEqualTo(DECK);
        assertThat(mage.passives()).isEqualTo(PASSIVES);
        assertThat(mage.powers()).isEqualTo(POWERS);
        assertThat(mage.talents()).as("no tree kept: BotBrain's").isEqualTo(BotBrain.setup(Hero.MAGE, BotBrain.Style.of(7L)).talents());

        // A bot of a hero with no deck there plays one of the others
        assertThat(bots.setupFor("Bot Varek", 7L, null).deck()).isEqualTo(DECK);

        // Changed in the account: changed for the bots from the next match on
        presets.save(id, 1, new PresetRequest("Mago", Hero.MAGE, PASSIVES, OTHER_DECK, POWERS));
        presets.save(id, 2, new PresetRequest("Guerreiro", Hero.WARRIOR, PASSIVES, DECK, POWERS));
        assertThat(bots.setupFor("Bot Morgana", 7L, null).deck()).isEqualTo(OTHER_DECK);
        assertThat(bots.setupFor("Bot Varek", 7L, null).hero()).isEqualTo(Hero.WARRIOR);

        // With the deck's own tree
        List<String> tree = BotBrain.setup(Hero.WARRIOR, BotBrain.Style.TEMPO).talents();
        presets.save(id, 2, new PresetRequest("Guerreiro", Hero.WARRIOR, PASSIVES, DECK, POWERS, tree, null));
        assertThat(bots.setupFor("Bot Varek", 8L, null).talents()).isEqualTo(tree);

        presets.delete(id, 1);
        presets.delete(id, 2);
        assertThat(bots.setupFor("Bot Morgana", 7L, null)).isEqualTo(BotBrain.setup(Hero.MAGE, BotBrain.Style.of(7L)));
    }
}
