package com.neverlucky.login.portal;

import com.neverlucky.login.model.User;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.time.Instant;
import java.util.*;

/**
 * The portal's news and polls. Anyone reads the news that are visible and already published, and the
 * newest active poll with each option's share; only an account votes, once per poll, and may change
 * its vote (voting again for the same option changes nothing). Only the admins write (AdminAccess,
 * checked by the controller on every call). A vote keeps the account and the option, nothing else.
 */
@Service
public class PortalService {

    /** The most news the portal is sent at once. */
    static final int NEWS_SHOWN = 20;
    static final int MIN_OPTIONS = 2;
    static final int MAX_OPTIONS = 8;

    private final PortalNewsRepository news;
    private final PortalPollRepository polls;
    private final PortalPollOptionRepository options;
    private final PortalPollVoteRepository votes;
    private final TransactionTemplate transaction;
    private final Clock clock;

    public PortalService(PortalNewsRepository news, PortalPollRepository polls, PortalPollOptionRepository options,
                         PortalPollVoteRepository votes, TransactionTemplate transaction, Clock clock) {
        this.news = news;
        this.polls = polls;
        this.options = options;
        this.votes = votes;
        this.transaction = transaction;
        this.clock = clock;
    }

    // ── What anyone reads ───────────────────────────────────────────────

    public record NewsView(Long id, String titlePt, String titleEn, String bodyPt, String bodyEn, Instant publishedAt, boolean visible) {
        static NewsView of(PortalNews n) {
            return new NewsView(n.getId(), n.getTitlePt(), n.getTitleEn(), n.getBodyPt(), n.getBodyEn(), n.getPublishedAt(), Boolean.TRUE.equals(n.getVisible()));
        }
    }

    public record OptionView(Long id, String labelPt, String labelEn, long votes, int percent) {}

    /** A poll as the portal shows it. myOption: what this account voted for, or null. */
    public record PollView(Long id, String questionPt, String questionEn, boolean active, long total, Long myOption, List<OptionView> options) {}

    public List<NewsView> publishedNews() {
        return news.findByVisibleTrueAndPublishedAtLessThanEqualOrderByPublishedAtDescIdDesc(clock.instant(), PageRequest.of(0, NEWS_SHOWN))
                .stream().map(NewsView::of).toList();
    }

    /** The newest active poll, or empty when there is none. */
    @Transactional(readOnly = true)
    public Optional<PollView> activePoll(User viewer) {
        return polls.findFirstByActiveTrueOrderByCreatedAtDescIdDesc().map(poll -> view(poll, viewer));
    }

    // ── Voting ──────────────────────────────────────────────────────────

    /**
     * The account's vote in an active poll, for one of its options: a first vote, a change, or the same
     * vote again (nothing changes). Two calls at once of the same account end in one vote: the table
     * keeps one row per account and poll, and the one that loses the race updates the winner's row.
     */
    public PollView vote(User voter, Long pollId, Long optionId) {
        if (voter == null) throw new SecurityException("Not authenticated");
        try {
            transaction.executeWithoutResult(status -> castVote(voter, pollId, optionId));
        } catch (DataIntegrityViolationException raced) {
            transaction.executeWithoutResult(status -> castVote(voter, pollId, optionId));
        }
        return transaction.execute(status -> view(polls.findById(pollId).orElseThrow(), voter));
    }

    private void castVote(User voter, Long pollId, Long optionId) {
        PortalPoll poll = polls.findById(pollId).orElseThrow(() -> new NoSuchElementException("Poll not found"));
        if (!Boolean.TRUE.equals(poll.getActive())) throw new IllegalArgumentException("Poll closed");
        PortalPollOption option = options.findById(optionId == null ? -1L : optionId)
                .filter(o -> o.getPollId().equals(pollId))
                .orElseThrow(() -> new IllegalArgumentException("Unknown option"));
        PortalPollVote vote = votes.findByPollIdAndUserId(pollId, voter.getId()).orElseGet(PortalPollVote::new);
        if (option.getId().equals(vote.getOptionId())) return; // the same vote again
        vote.setPollId(pollId);
        vote.setUserId(voter.getId());
        vote.setOptionId(option.getId());
        vote.setVotedAt(clock.instant());
        votes.saveAndFlush(vote);
    }

    private PollView view(PortalPoll poll, User viewer) {
        List<PortalPollOption> list = options.findByPollIdOrderByPositionAscIdAsc(poll.getId());
        Map<Long, Long> counted = new HashMap<>();
        for (PortalPollVoteRepository.Count count : votes.countByOption(poll.getId())) counted.put(count.getOptionId(), count.getVotes());
        long[] each = list.stream().mapToLong(o -> counted.getOrDefault(o.getId(), 0L)).toArray();
        int[] percents = percents(each);
        List<OptionView> shown = new ArrayList<>();
        for (int i = 0; i < list.size(); i++) {
            PortalPollOption o = list.get(i);
            shown.add(new OptionView(o.getId(), o.getLabelPt(), o.getLabelEn(), each[i], percents[i]));
        }
        Long mine = viewer == null ? null : votes.findByPollIdAndUserId(poll.getId(), viewer.getId()).map(PortalPollVote::getOptionId).orElse(null);
        return new PollView(poll.getId(), poll.getQuestionPt(), poll.getQuestionEn(), Boolean.TRUE.equals(poll.getActive()),
                Arrays.stream(each).sum(), mine, shown);
    }

    /**
     * Whole percentages that add up to exactly 100 (0 each with no vote): each option gets its share
     * rounded down, and the points left go to the largest remainders, the first option winning a tie.
     */
    static int[] percents(long[] votes) {
        int[] out = new int[votes.length];
        long total = Arrays.stream(votes).sum();
        if (total == 0) return out;
        long[] remainders = new long[votes.length];
        int given = 0;
        for (int i = 0; i < votes.length; i++) {
            out[i] = (int) (votes[i] * 100 / total);
            remainders[i] = votes[i] * 100 % total;
            given += out[i];
        }
        Integer[] order = new Integer[votes.length];
        for (int i = 0; i < order.length; i++) order[i] = i;
        Arrays.sort(order, (a, b) -> Long.compare(remainders[b], remainders[a]));
        for (int k = 0; given < 100; k++, given++) out[order[k % order.length]]++;
        return out;
    }

    // ── What the admins write ───────────────────────────────────────────

    public record NewsInput(String titlePt, String titleEn, String bodyPt, String bodyEn, Instant publishedAt, Boolean visible) {}

    public record PollInput(String questionPt, String questionEn, List<OptionInput> options, Boolean active) {}

    public record OptionInput(String labelPt, String labelEn) {}

    public List<NewsView> allNews() {
        return news.findAllByOrderByPublishedAtDescIdDesc().stream().map(NewsView::of).toList();
    }

    @Transactional
    public NewsView createNews(NewsInput input) {
        PortalNews item = new PortalNews();
        write(item, input);
        return NewsView.of(news.save(item));
    }

    @Transactional
    public NewsView updateNews(Long id, NewsInput input) {
        PortalNews item = news.findById(id).orElseThrow(() -> new NoSuchElementException("News not found"));
        write(item, input);
        return NewsView.of(news.save(item));
    }

    @Transactional
    public void deleteNews(Long id) {
        if (!news.existsById(id)) throw new NoSuchElementException("News not found");
        news.deleteById(id);
    }

    private void write(PortalNews item, NewsInput input) {
        if (input == null) throw new IllegalArgumentException("Missing news");
        item.setTitlePt(text(input.titlePt(), 140, "titlePt"));
        item.setTitleEn(text(input.titleEn(), 140, "titleEn"));
        item.setBodyPt(text(input.bodyPt(), 2000, "bodyPt"));
        item.setBodyEn(text(input.bodyEn(), 2000, "bodyEn"));
        item.setPublishedAt(input.publishedAt() != null ? input.publishedAt() : item.getPublishedAt() != null ? item.getPublishedAt() : clock.instant());
        item.setVisible(input.visible() == null ? (item.getVisible() == null || item.getVisible()) : input.visible());
    }

    @Transactional(readOnly = true)
    public List<PollView> allPolls() {
        return polls.findAllByOrderByCreatedAtDescIdDesc().stream().map(poll -> view(poll, null)).toList();
    }

    /** A new poll with its options. Made active, it closes every other poll: the portal shows one. */
    @Transactional
    public PollView createPoll(PollInput input) {
        if (input == null) throw new IllegalArgumentException("Missing poll");
        List<OptionInput> given = input.options() == null ? List.of() : input.options();
        if (given.size() < MIN_OPTIONS || given.size() > MAX_OPTIONS) throw new IllegalArgumentException("A poll has 2 to 8 options");
        PortalPoll poll = new PortalPoll();
        poll.setQuestionPt(text(input.questionPt(), 200, "questionPt"));
        poll.setQuestionEn(text(input.questionEn(), 200, "questionEn"));
        poll.setActive(Boolean.TRUE.equals(input.active()));
        poll.setCreatedAt(clock.instant());
        poll = polls.save(poll);
        int position = 1;
        for (OptionInput o : given) {
            if (o == null) throw new IllegalArgumentException("Missing option");
            PortalPollOption option = new PortalPollOption();
            option.setPollId(poll.getId());
            option.setLabelPt(text(o.labelPt(), 100, "labelPt"));
            option.setLabelEn(text(o.labelEn(), 100, "labelEn"));
            option.setPosition(position++);
            options.save(option);
        }
        if (poll.getActive()) polls.deactivateAllBut(poll.getId());
        return view(poll, null);
    }

    /** Opens or closes a poll; opening one closes the others. Its options and votes stay as they are. */
    @Transactional
    public PollView setPollActive(Long id, boolean active) {
        PortalPoll poll = polls.findById(id).orElseThrow(() -> new NoSuchElementException("Poll not found"));
        poll.setActive(active);
        polls.save(poll);
        if (active) polls.deactivateAllBut(id);
        return view(poll, null);
    }

    @Transactional
    public void deletePoll(Long id) {
        if (!polls.existsById(id)) throw new NoSuchElementException("Poll not found");
        votes.deleteByPollId(id);
        options.deleteByPollId(id);
        polls.deleteById(id);
    }

    private static String text(String value, int max, String field) {
        String trimmed = value == null ? "" : value.trim();
        if (trimmed.isEmpty() || trimmed.length() > max) throw new IllegalArgumentException(field + " must have 1 to " + max + " characters");
        return trimmed;
    }
}
