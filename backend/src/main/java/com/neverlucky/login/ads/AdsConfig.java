package com.neverlucky.login.ads;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Ads, all off by default. The banner is an experiment: ADS_BANNER_PERCENT of the accounts (0 to
 * 100, fixed per account) are in the group that sees it; the others are the control group. The
 * rewarded ad is a button outside the match that lends a skin for a day, ADS_REWARDED_DAILY_CAP
 * times a day at most. Neither ever reaches a match, ranked, the tutorial or a result screen.
 */
@Component
public class AdsConfig {

    /** Watching shorter than this does not count as having watched (the placeholder lasts longer). */
    public static final int MIN_AD_SECONDS = 10;

    private final int bannerPercent;
    private final boolean rewardedEnabled;
    private final int rewardedDailyCap;

    public AdsConfig(@Value("${ads.banner-percent:0}") int bannerPercent,
                     @Value("${ads.rewarded-enabled:false}") boolean rewardedEnabled,
                     @Value("${ads.rewarded-daily-cap:3}") int rewardedDailyCap) {
        this.bannerPercent = Math.max(0, Math.min(100, bannerPercent));
        this.rewardedEnabled = rewardedEnabled;
        this.rewardedDailyCap = Math.max(0, rewardedDailyCap);
    }

    public int bannerPercent() { return bannerPercent; }
    public boolean rewardedEnabled() { return rewardedEnabled && rewardedDailyCap > 0; }
    public int rewardedDailyCap() { return rewardedDailyCap; }

    /** 0 to 99, the same for an account every time, so a player stays in one group. */
    public static int bucketOf(Long userId) {
        long x = userId * 0x9E3779B97F4A7C15L;
        x ^= (x >>> 31);
        x *= 0xBF58476D1CE4E5B9L;
        x ^= (x >>> 29);
        return (int) Math.floorMod(x, 100L);
    }

    /** "banner" or "none": the group of the experiment, before asking whether ads are hidden. */
    public String groupOf(Long userId) {
        return bucketOf(userId) < bannerPercent ? "banner" : "none";
    }
}
