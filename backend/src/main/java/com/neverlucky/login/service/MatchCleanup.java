package com.neverlucky.login.service;

import com.neverlucky.login.model.Game;
import com.neverlucky.login.repository.MatchCleanupRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.function.Supplier;
import java.util.function.ToIntFunction;

/**
 * Once a day the old matches give their space back. Of a match over for a while (finished, or an
 * invite declined; game.cleanup.finished-after, 7 days) only its row in games stays: who played,
 * who won, the points. Its two states go, and with them the cards, their effects, the powers and
 * the passives, which only the match itself read. Read again, it comes without them
 * (GameService.convertToDTO), and every move on it is refused as on any match that is over.
 *
 * Before that, an invite nobody answered in a day is declined, and a friendly match left in its
 * setup for a day is over, with no winner and no points (a ranked one is not touched: its points
 * are the business of GameService.claimVictory and of the bots). The cards no pile holds any more
 * go too (MatchCleanupRepository.LOOSE). Nothing else is ever touched: no match in play, however
 * old, no order, payment or audit entry (MatchCleanupTest).
 *
 * In small batches, each in its own transaction: no table stays locked for long, and a failure
 * undoes only its own batch and stops the run; the next run takes it again. The server sleeps when
 * nobody plays (Render), so a fixed hour could always find it asleep: the first run is a while after
 * it wakes up, then one a day for as long as it stays up.
 */
@Service
public class MatchCleanup {

    private static final Logger log = LoggerFactory.getLogger(MatchCleanup.class);

    /** Matches (or cards) per transaction. */
    static final int BATCH = 100;
    /** Batches of each kind per run, whatever is left: the next run goes on. */
    static final int MAX_BATCHES = 500;

    private final MatchCleanupRepository old;
    private final TransactionTemplate transaction;
    private final boolean enabled;
    private final Duration finishedAfter;
    private final Duration invitesAfter;
    private final Duration setupAfter;

    public MatchCleanup(MatchCleanupRepository old, TransactionTemplate transaction,
                        @Value("${game.cleanup.enabled:true}") boolean enabled,
                        @Value("${game.cleanup.finished-after:7d}") Duration finishedAfter,
                        @Value("${game.cleanup.invites-after:1d}") Duration invitesAfter,
                        @Value("${game.cleanup.setup-after:1d}") Duration setupAfter) {
        this.old = old;
        this.transaction = transaction;
        this.enabled = enabled;
        this.finishedAfter = finishedAfter;
        this.invitesAfter = invitesAfter;
        this.setupAfter = setupAfter;
    }

    /** What one run did. cards: those of the matches emptied; looseCards: those no pile held. */
    public record Done(int invites, int setups, int matches, int cards, int looseCards) {
        boolean nothing() {
            return invites + setups + matches + cards + looseCards == 0;
        }
    }

    @Scheduled(initialDelayString = "PT10M", fixedDelayString = "P1D")
    public void daily() {
        if (!enabled) return;
        try {
            Done done = run(BATCH);
            if (!done.nothing()) {
                log.info("Old matches: {} invites declined, {} setups closed, {} matches emptied ({} cards), {} loose cards",
                        done.invites(), done.setups(), done.matches(), done.cards(), done.looseCards());
            }
        } catch (RuntimeException e) {
            log.warn("The cleanup of old matches stopped: {}", e.toString());
        }
    }

    Done run(int batch) {
        LocalDateTime now = LocalDateTime.now();
        PageRequest page = PageRequest.of(0, batch);

        int invites = inBatches(batch,
                () -> old.findInvitesSentBefore(now.minus(invitesAfter), page),
                ids -> old.declineInvites(ids, now));
        int setups = inBatches(batch,
                () -> old.findSetupsLeftBefore(now.minus(setupAfter), page),
                ids -> old.closeSetups(ids, now.minus(setupAfter), now));

        int[] cards = {0};
        int matches = inBatches(batch,
                () -> old.findOverBefore(List.of(Game.GameStatus.FINISHED, Game.GameStatus.DECLINED),
                        now.minus(finishedAfter), page),
                ids -> {
                    cards[0] += empty(ids);
                    return ids.size();
                });

        int looseCards = inBatches(batch, () -> old.findLooseCards(batch), ids -> {
            old.deleteEffectsOfLooseCards(ids);
            return old.deleteLooseCards(ids);
        });
        return new Done(invites, setups, matches, cards[0], looseCards);
    }

    /** The states of these matches, and all that hangs from them, in the order of the foreign keys. */
    private int empty(List<Long> games) {
        List<Long> states = old.statesOf(games);
        old.letGoOfStates(games);
        if (states.isEmpty()) return 0;
        old.deleteEffectsInPiles(states);
        int cards = old.deleteCardsInPiles(states);
        old.deletePowers(states);
        old.deletePassives(states);
        old.deleteStates(states);
        return cards;
    }

    /**
     * Finds a batch and deals with it in one transaction, until a batch comes back short. Whatever
     * was dealt with is no longer found, so each batch is a new one.
     */
    private int inBatches(int batch, Supplier<List<Long>> find, ToIntFunction<List<Long>> deal) {
        int total = 0;
        for (int round = 0; round < MAX_BATCHES; round++) {
            int[] found = {0};
            Integer dealt = transaction.execute(tx -> {
                List<Long> ids = find.get();
                found[0] = ids.size();
                return ids.isEmpty() ? 0 : deal.applyAsInt(ids);
            });
            total += dealt == null ? 0 : dealt;
            if (found[0] < batch) break;
        }
        return total;
    }
}
