package com.neverlucky.login.service;

import com.neverlucky.login.dto.ChallengeDTO;
import com.neverlucky.login.dto.ChallengeResultRequest;
import com.neverlucky.login.model.ChallengeScore;
import com.neverlucky.login.model.PlayerProgress;
import com.neverlucky.login.repository.ChallengeScoreRepository;
import com.neverlucky.login.repository.PlayerProgressRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Progress in the modes against the computer. Those matches are played in the browser, so the
 * server trusts the result it is told, as long as the level had been unlocked, the numbers are
 * possible (ChallengeResultRequest) and the wins come no faster than they can be played (WinPace).
 */
@Service
@Transactional
public class ProgressService {

    static final int STORY_CHAPTERS = 10;
    static final int VICTORY = 100;
    static final int MAX_LIFE_BONUS = 50;
    static final int MAX_SPEED_BONUS = 50;
    static final int FAST_ROUNDS = 5;         // up to this many, the whole speed bonus
    static final int SLOW_ROUND_COST = 4;     // what each one after that takes from it
    static final int DEFEAT_PENALTY = 10;     // percent
    static final int MAX_DEFEAT_PENALTY = 50; // percent
    private static final int RANKING_SIZE = 50;
    /** The last rival of the table (challenge.js): the progress brought from a device stops there. */
    static final int MOST_IMPORTED = 10;

    private final PlayerProgressRepository progress;
    private final ChallengeScoreRepository scores;
    private final WinPace pace;

    public ProgressService(PlayerProgressRepository progress, ChallengeScoreRepository scores, WinPace pace) {
        this.progress = progress;
        this.scores = scores;
        this.pace = pace;
    }

    // ── Challenge ───────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public ChallengeDTO challenge(Long userId) {
        return view(userId, null);
    }

    public ChallengeDTO record(Long userId, ChallengeResultRequest result) {
        // Locked: two results of the same player at once are counted one after the other
        PlayerProgress mine = progress.lockById(userId).orElseGet(() -> find(userId));
        int level = result.level();
        if (level > mine.getChallengeBest()) throw new IllegalArgumentException("Level not unlocked yet");
        if (result.won()) pace.take(mine, level);

        ChallengeScore score = scores.findByUserIdAndLevel(userId, level).orElseGet(() -> {
            ChallengeScore fresh = new ChallengeScore();
            fresh.setUserId(userId);
            fresh.setLevel(level);
            return fresh;
        });

        int gained = 0;
        if (result.won()) {
            int points = points(level, result.life(), result.rounds(), score.getDefeats());
            gained = Math.max(0, points - score.getPoints());
            score.setPoints(score.getPoints() + gained);
            score.setDefeats(0);
            mine.setChallengeLevel(Math.max(mine.getChallengeLevel(), level + 1));
            mine.setChallengeBest(Math.max(mine.getChallengeBest(), level + 1));
        } else {
            score.setDefeats(score.getDefeats() + 1);
        }
        progress.save(mine);
        scores.save(score);
        return view(userId, (long) gained);
    }

    /**
     * Takes in what was done in this device before the progress was kept in the account, once and up
     * to MOST_IMPORTED: a new account cannot start at level 100. Gives no points.
     */
    public ChallengeDTO bring(Long userId, int level, int best) {
        PlayerProgress mine = find(userId);
        if (mine.getChallengeBest() == 1) {
            int reached = Math.min(MOST_IMPORTED, Math.max(level, best));
            mine.setChallengeBest(reached);
            mine.setChallengeLevel(Math.min(level, reached));
            progress.save(mine);
        }
        return view(userId, null);
    }

    public ChallengeDTO restart(Long userId) {
        PlayerProgress mine = find(userId);
        mine.setChallengeLevel(1);
        progress.save(mine);
        return view(userId, null);
    }

    static int points(int level, int life, int rounds, int defeats) {
        int speed = Math.max(0, MAX_SPEED_BONUS - SLOW_ROUND_COST * Math.max(0, rounds - FAST_ROUNDS));
        int whole = level * (VICTORY + Math.min(MAX_LIFE_BONUS, life) + speed);
        return whole * (100 - Math.min(MAX_DEFEAT_PENALTY, DEFEAT_PENALTY * defeats)) / 100;
    }

    private ChallengeDTO view(Long userId, Long gained) {
        PlayerProgress mine = find(userId);
        int level = mine.getChallengeLevel();
        ChallengeScore here = scores.findByUserIdAndLevel(userId, level).orElseGet(ChallengeScore::new);
        long total = scores.totalOf(userId);
        return new ChallengeDTO(mine.getChallengeBest() > 1, level, mine.getChallengeBest(), total,
                total > 0 ? scores.playersAbove(total) + 1 : null, here.getDefeats(),
                points(level, MAX_LIFE_BONUS, 1, here.getDefeats()), here.getPoints(), gained,
                scores.ranking(PageRequest.of(0, RANKING_SIZE)).stream()
                        .map(r -> new ChallengeDTO.Entry(r.getUsername(), r.getScore(), r.getLevel())).toList());
    }

    // ── Story ───────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public int storyChapters(Long userId) {
        return find(userId).getStoryChapters();
    }

    /** Never goes back: an old chapter can be played again. */
    public int finishChapter(Long userId, int chapter) {
        if (chapter < 1 || chapter > STORY_CHAPTERS) throw new IllegalArgumentException("Unknown chapter");
        PlayerProgress mine = find(userId);
        mine.setStoryChapters(Math.max(mine.getStoryChapters(), chapter));
        progress.save(mine);
        return mine.getStoryChapters();
    }

    private PlayerProgress find(Long userId) {
        return progress.findById(userId).orElseGet(() -> {
            PlayerProgress fresh = new PlayerProgress();
            fresh.setUserId(userId);
            return fresh;
        });
    }
}
