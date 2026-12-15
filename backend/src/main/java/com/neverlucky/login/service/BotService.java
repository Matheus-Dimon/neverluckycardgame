package com.neverlucky.login.service;

import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;

/**
 * The bots of the ranked queue: when nobody else is there to play (MatchmakingService.BOT_AFTER),
 * the player faces one of them, played by the server at its best (BotBrain, MatchClock).
 *
 * They are accounts of their own, made the first time they are needed. Their names have a space,
 * which no player can register, and say "Bot": nobody is fooled into thinking it is a person.
 * They keep no ranked points and earn no season xp (RankedService, GameService.finish).
 */
@Service
public class BotService {

    /** Each bot always plays the same hero, so they feel like different opponents. */
    static final Map<String, Hero> ROSTER = new LinkedHashMap<>();
    static {
        ROSTER.put("Bot Varek",   Hero.WARRIOR);
        ROSTER.put("Bot Morgana", Hero.MAGE);
        ROSTER.put("Bot Sylas",   Hero.ARCHER);
        ROSTER.put("Bot Brakka",  Hero.WARRIOR);
        ROSTER.put("Bot Elowen",  Hero.ARCHER);
        ROSTER.put("Bot Corvo",   Hero.MAGE);
    }
    /** No password hashes to this, so nobody can log in as a bot. */
    private static final String NO_PASSWORD = "!bot-cannot-log-in";

    private final UserRepository users;

    public BotService(UserRepository users) {
        this.users = users;
    }

    static Hero heroOf(String username) {
        return ROSTER.getOrDefault(username, Hero.WARRIOR);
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
}
