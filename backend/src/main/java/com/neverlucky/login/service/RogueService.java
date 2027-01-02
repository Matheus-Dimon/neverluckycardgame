package com.neverlucky.login.service;

import com.neverlucky.login.dto.RogueDTO;
import com.neverlucky.login.dto.RogueRequests;
import com.neverlucky.login.model.RogueRun;
import com.neverlucky.login.repository.RogueRunRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * The Dungeon, the roguelike mode: a run goes floor by floor against the computer and the first
 * defeat ends it. The matches are played in the browser, so, as in the Challenge, the server trusts
 * the result it is told, but only for the floor the run is on, once, in order, with possible numbers
 * (RogueRequests.Result) and no faster than the floors can be played (WinPace, shared with the Challenge).
 * A floor won is worth what a level of the Challenge is (ProgressService.points), without the
 * penalty for defeats, since a defeat ends the run. The ranking keeps each player's best run.
 */
@Service
@Transactional
public class RogueService {

    static final Set<String> HEROES = Set.of("WARRIOR", "MAGE", "ARCHER", "PRIESTESS", "ENCHANTRESS");
    private static final int RANKING_SIZE = 50;

    private final RogueRunRepository runs;
    private final Clock clock;
    private final WinPace pace;

    public RogueService(RogueRunRepository runs, Clock clock, WinPace pace) {
        this.runs = runs;
        this.clock = clock;
        this.pace = pace;
    }

    @Transactional(readOnly = true)
    public RogueDTO view(Long userId) {
        return view(userId, null);
    }

    /** A new run; the one going on, if any, ends where it is (its score stays). */
    public RogueDTO start(Long userId, RogueRequests.Start request) {
        if (!HEROES.contains(request.hero())) throw new IllegalArgumentException("Unknown hero");
        endAll(userId);
        RogueRun run = new RogueRun();
        run.setUserId(userId);
        run.setHero(request.hero());
        run.setStartedAt(Instant.now(clock));
        runs.save(run);
        return view(userId, null);
    }

    public RogueDTO record(Long userId, RogueRequests.Result result) {
        RogueRun run = runs.findById(result.runId())
                .filter(r -> r.getUserId().equals(userId))
                .orElseThrow(() -> new IllegalArgumentException("Unknown run"));
        if (run.getFinished()) throw new IllegalArgumentException("The run is over");
        if (!run.getFloor().equals(result.floor())) throw new IllegalArgumentException("Not the floor of the run");
        int gained = 0;
        if (result.won()) {
            pace.take(userId, run.getFloor());
            gained = ProgressService.points(run.getFloor(), result.life(), result.rounds(), 0);
            run.setScore(run.getScore() + gained);
            run.setFloor(run.getFloor() + 1);
        } else {
            finish(run);
        }
        runs.save(run);
        return view(userId, gained);
    }

    public RogueDTO abandon(Long userId) {
        endAll(userId);
        return view(userId, null);
    }

    private void endAll(Long userId) {
        for (RogueRun open : runs.findByUserIdAndFinishedFalse(userId)) {
            finish(open);
            runs.save(open);
        }
    }

    private void finish(RogueRun run) {
        run.setFinished(true);
        run.setEndedAt(Instant.now(clock));
    }

    private RogueDTO view(Long userId, Integer gained) {
        RogueDTO.Run current = runs.findFirstByUserIdAndFinishedFalseOrderByIdDesc(userId)
                .map(r -> new RogueDTO.Run(r.getId(), r.getHero(), r.getFloor(), r.getScore(), false))
                .orElse(null);
        RogueRun best = runs.findFirstByUserIdOrderByScoreDescIdAsc(userId).orElse(null);
        int bestScore = best == null ? 0 : best.getScore();
        int bestFloor = best == null ? 0 : best.getFloor() - 1;
        List<RogueDTO.Entry> ranking = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (RogueRunRepository.Row row : runs.ranking(PageRequest.of(0, RANKING_SIZE * 2))) {
            if (!seen.add(row.getUsername())) continue;
            ranking.add(new RogueDTO.Entry(row.getUsername(), row.getScore(), row.getFloor() - 1, row.getHero()));
            if (ranking.size() == RANKING_SIZE) break;
        }
        Long position = bestScore > 0 ? runs.playersAbove(bestScore) + 1 : null;
        return new RogueDTO(current, bestScore, bestFloor, position, gained, ranking);
    }
}
