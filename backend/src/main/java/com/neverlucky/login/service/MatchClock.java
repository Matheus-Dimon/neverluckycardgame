package com.neverlucky.login.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * What happens in the online matches without anybody asking: the turn passes when its time runs
 * out (GameService.TURN_TIME), a saved deck is taken for whoever does not choose one in a ranked
 * match (GameService.timeOutDeckChoice), and the bots of the ranked queue play (GameService.botStep).
 * Tests that move the time by hand turn it off with game.clock.enabled=false.
 */
@Component
@ConditionalOnProperty(name = "game.clock.enabled", havingValue = "true", matchIfMissing = true)
public class MatchClock {

    private static final Logger log = LoggerFactory.getLogger(MatchClock.class);

    private final GameService games;

    public MatchClock(GameService games) {
        this.games = games;
    }

    @Scheduled(initialDelayString = "PT15S", fixedDelayString = "PT1S")
    public void turns() {
        for (Long gameId : games.overdueTurns()) {
            try {
                games.timeOutTurn(gameId);
            } catch (RuntimeException e) {
                log.warn("Could not end the turn of game {}: {}", gameId, e.toString());
            }
        }
        for (Long gameId : games.overdueDeckChoices()) {
            try {
                games.timeOutDeckChoice(gameId);
            } catch (RuntimeException e) {
                log.warn("Could not choose the deck of game {}: {}", gameId, e.toString());
            }
        }
    }

    /**
     * A few times a second: each bot that has a move to make now makes it. Only those matches are
     * loaded (GameService.botMovesDue); a match on the human's turn is not touched.
     */
    @Scheduled(initialDelayString = "PT20S", fixedDelayString = "PT0.4S")
    public void bots() {
        for (Long gameId : games.botMovesDue()) {
            try {
                games.botStep(gameId, true);
            } catch (RuntimeException e) {
                // The turn still passes when its time runs out
                log.warn("Bot move failed in game {}: {}", gameId, e.toString());
            }
        }
    }
}
