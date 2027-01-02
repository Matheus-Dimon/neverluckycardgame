package com.neverlucky.login.service;

import com.neverlucky.login.cosmetics.CosmeticCatalog;
import com.neverlucky.login.cosmetics.CosmeticItem;
import com.neverlucky.login.dto.PresetDTO;
import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.User;
import com.neverlucky.login.payments.ProductCatalog;
import com.neverlucky.login.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.SplittableRandom;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Stream;

/**
 * The bots of the ranked queue: when nobody else is there to play (MatchmakingService.BOT_AFTER),
 * the player faces one of them, played by the server at its best (BotBrain, MatchClock).
 *
 * They are accounts of their own, made the first time they are needed. Their names have a space,
 * which no player can register, and say "Bot": nobody is fooled into thinking it is a person.
 * They keep no ranked points and earn no season xp (RankedService, GameService.finish).
 *
 * Their decks are the ones saved in the owner's test account (admin.test-account.username), read
 * again at every match: a deck changed there is the bots' deck from the next match on. Without
 * that account, or with no ready deck in it, they play the decks of BotBrain.
 *
 * A bot never plays the hero of who it faces: it waits for them to choose (GameService.botStep), and if they
 * took its own it plays another one.
 *
 * In each match they wear a matching set of their hero, drawn at random (lookFor). They own none of it.
 */
@Service
public class BotService {

    private static final Logger log = LoggerFactory.getLogger(BotService.class);

    /** Each bot plays the same hero whenever it can, so they feel like different opponents. */
    static final Map<String, Hero> ROSTER = new LinkedHashMap<>();
    static {
        ROSTER.put("Bot Varek",   Hero.WARRIOR);
        ROSTER.put("Bot Morgana", Hero.MAGE);
        ROSTER.put("Bot Sylas",   Hero.ARCHER);
        ROSTER.put("Bot Brakka",  Hero.WARRIOR);
        ROSTER.put("Bot Elowen",  Hero.ARCHER);
        ROSTER.put("Bot Corvo",   Hero.MAGE);
        ROSTER.put("Bot Celeste", Hero.PRIESTESS);
        ROSTER.put("Bot Cadenza", Hero.ENCHANTRESS);
    }
    /** The set of the season's pass, which has a skin for every hero; the others are the shop's (ProductCatalog.SETS). */
    private static final List<List<String>> PASS_SETS = List.of(
            List.of("skin_guerreiro_cinzas", "frame_cinzas", "board_salao_cinzas"),
            List.of("skin_mago_cinzas", "frame_cinzas", "board_salao_cinzas"),
            List.of("skin_arqueiro_cinzas", "frame_cinzas", "board_salao_cinzas"),
            List.of("skin_sacerdotisa_cinzas", "frame_cinzas", "board_salao_cinzas"),
            List.of("skin_encantadora_cinzas", "frame_cinzas", "board_salao_cinzas"));
    /** No password hashes to this, so nobody can log in as a bot. */
    private static final String NO_PASSWORD = "!bot-cannot-log-in";

    private final UserRepository users;
    private final CosmeticCatalog cosmetics;

    // Optional: tests that build the services by hand have none, and the bots then play BotBrain's decks
    @Autowired(required = false)
    private PresetService presets;
    @Value("${admin.test-account.username:admin}")
    private String deckOwner = "admin";

    public BotService(UserRepository users, CosmeticCatalog cosmetics) {
        this.users = users;
        this.cosmetics = cosmetics;
    }

    /** The hero that bot plays in that match against `rival` (null: not known): its own, or any other if it is the same. */
    static Hero heroOf(String username, Long gameId, Hero rival) {
        Hero own = ROSTER.getOrDefault(username, Hero.WARRIOR);
        if (own != rival) return own;
        List<Hero> others = Stream.of(Hero.values()).filter(hero -> hero != rival).toList();
        return others.get(new SplittableRandom(gameId == null ? 0L : gameId).nextInt(others.size()));
    }

    /** A bot to play now, picked at random. */
    public synchronized Long pick() {
        List<String> names = new ArrayList<>(ROSTER.keySet());
        String name = names.get(ThreadLocalRandom.current().nextInt(names.size()));
        User bot = users.findByUsername(name);
        if (bot == null) {
            bot = new User();
            bot.setUsername(name);
            bot.setPassword(NO_PASSWORD);
            bot.setBot(true);
            bot = users.save(bot);
        }
        return bot.getId();
    }

    /**
     * What that bot takes into that match: a ready deck of the owner's test account, of the bot's own
     * hero if there is one (any other otherwise), with the deck's own talent tree
     * (BotBrain's when it has no point spent). Never one of the `rival`'s hero (null: not known).
     * The same match always gets the same deck, so the steps of the setup agree with each other.
     */
    public BotBrain.Setup setupFor(String botName, Long gameId, Hero rival) {
        Hero hero = heroOf(botName, gameId, rival);
        BotBrain.Style style = BotBrain.Style.of(gameId);
        try {
            List<PresetDTO> decks = ownerDecks().stream().filter(deck -> heroOf(deck) != rival).toList();
            if (!decks.isEmpty()) {
                List<PresetDTO> same = decks.stream().filter(deck -> heroOf(deck) == hero).toList();
                List<PresetDTO> from = same.isEmpty() ? decks : same;
                PresetDTO deck = from.get((int) Math.floorMod(gameId == null ? 0L : gameId, (long) from.size()));
                Hero played = heroOf(deck);
                List<String> tree = deck.talents().isEmpty() ? BotBrain.setup(played, style).talents() : deck.talents();
                return new BotBrain.Setup(played, List.copyOf(deck.passiveSkills()), List.copyOf(deck.deckCards()),
                        List.copyOf(deck.heroPowers()), true, List.copyOf(tree));
            }
        } catch (RuntimeException e) {
            // The match always goes on: with BotBrain's decks
            log.warn("The decks of '{}' could not be read for the bots: {}", deckOwner, e.toString());
        }
        return BotBrain.setup(hero, style);
    }

    private static Hero heroOf(PresetDTO deck) {
        return deck.hero() == null ? Hero.WARRIOR : deck.hero();
    }

    /**
     * What that bot wears in that match, slot -> item: one of the matching sets (skin, frame and board)
     * of the hero it plays there (null: it has not chosen yet, and is dressed as its own).
     * The same match always gets the same set, so reloading the page changes nothing.
     */
    public Map<String, String> lookFor(String botName, Long gameId, Hero played) {
        List<List<CosmeticItem>> sets = setsOf(played != null ? played : setupFor(botName, gameId, null).hero());
        // SplittableRandom, because the first numbers of Random are alike for ids that follow each other
        List<CosmeticItem> drawn = sets.get(new SplittableRandom(gameId).nextInt(sets.size()));
        Map<String, String> look = new LinkedHashMap<>();
        for (CosmeticItem item : drawn) look.put(item.slot(), item.id());
        return look;
    }

    /** The matching sets whose skin dresses this hero. */
    List<List<CosmeticItem>> setsOf(Hero hero) {
        return Stream.concat(ProductCatalog.SETS.values().stream(), PASS_SETS.stream())
                .map(ids -> ids.stream().map(id -> cosmetics.find(id).orElseThrow()).toList())
                .filter(items -> items.stream().anyMatch(item -> item.hero() == hero))
                .toList();
    }

    /** The ready decks of the owner's test account, in the order of its slots. */
    private List<PresetDTO> ownerDecks() {
        if (presets == null || deckOwner == null || deckOwner.isBlank()) return List.of();
        User owner = users.findByUsername(deckOwner.trim());
        if (owner == null || owner.isBot() || owner.isDeleted()) return List.of();
        return presets.listReady(owner.getId());
    }
}
