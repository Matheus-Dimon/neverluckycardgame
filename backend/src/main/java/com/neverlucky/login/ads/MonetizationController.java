package com.neverlucky.login.ads;

import com.neverlucky.login.config.SignedInAccount;
import com.neverlucky.login.model.User;
import com.neverlucky.login.season.SeasonService;
import com.neverlucky.login.service.UserService;
import com.neverlucky.login.supporter.SupporterService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * What the menus need to know about ads for this account, decided on the server: a supporter or
 * an active pass holder never gets the banner and never needs an ad. And the rewarded skin trial.
 */
@RestController
public class MonetizationController {

    public record StartRequest(String itemId) {}
    public record TokenRequest(String token) {}

    private final AdsConfig ads;
    private final SupporterService supporter;
    private final SeasonService season;
    private final TrialService trials;
    private final UserService users;

    public MonetizationController(AdsConfig ads, SupporterService supporter, SeasonService season,
                                  TrialService trials, UserService users) {
        this.ads = ads;
        this.supporter = supporter;
        this.season = season;
        this.trials = trials;
        this.users = users;
    }

    /**
     * bannerGroup: "banner" or "none" for the experiment, null for whoever has ads hidden (they are
     * outside it). showBanner is what the menus obey.
     */
    @GetMapping("/api/monetization/me")
    public Map<String, Object> me(Authentication auth) {
        Long id = current(auth).getId();
        boolean isSupporter = supporter.activeNow(id);
        boolean passPremium = season.premiumNow(id);
        boolean adsHidden = isSupporter || passPremium;
        String group = adsHidden || ads.bannerPercent() == 0 ? null : ads.groupOf(id);
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("supporter", isSupporter);
        answer.put("passPremium", passPremium);
        answer.put("adsHidden", adsHidden);
        answer.put("bannerGroup", group);
        answer.put("showBanner", "banner".equals(group));
        answer.put("bannerExperiment", ads.bannerPercent() > 0);
        answer.put("seasonRunning", season.runningNow());
        answer.put("rewarded", trials.status(id));
        return answer;
    }

    @PostMapping("/api/rewards/trial/start")
    public TrialService.Started start(@RequestBody StartRequest req, Authentication auth) {
        return trials.start(current(auth).getId(), req == null ? null : req.itemId());
    }

    @PostMapping("/api/rewards/trial/complete")
    public TrialService.Granted complete(@RequestBody TokenRequest req, Authentication auth) {
        return trials.complete(current(auth).getId(), req == null ? null : req.token());
    }

    @PostMapping("/api/rewards/trial/abandon")
    public Map<String, Boolean> abandon(@RequestBody TokenRequest req, Authentication auth) {
        trials.abandon(current(auth).getId(), req == null ? null : req.token());
        return Map.of("ok", true);
    }

    private User current(Authentication auth) {
        User user = SignedInAccount.of(auth, users::findByUsername);
        if (user == null) throw new SecurityException("Not authenticated");
        return user;
    }
}
