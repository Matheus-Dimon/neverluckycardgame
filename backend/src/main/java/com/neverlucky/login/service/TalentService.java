package com.neverlucky.login.service;

import com.neverlucky.login.model.Hero;
import com.neverlucky.login.model.TalentBuild;
import com.neverlucky.login.repository.TalentBuildRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/** The talent trees saved in the player's account, one for each hero. */
@Service
@Transactional
public class TalentService {

    private final TalentBuildRepository builds;

    public TalentService(TalentBuildRepository builds) {
        this.builds = builds;
    }

    /** Only the heroes with a saved tree; one that a change of the rules made invalid counts as not saved. */
    @Transactional(readOnly = true)
    public Map<Hero, List<String>> list(Long userId) {
        Map<Hero, List<String>> all = new EnumMap<>(Hero.class);
        for (TalentBuild build : builds.findByUserId(userId))
            if (TalentTree.valid(build.getHero(), build.getTalents())) all.put(build.getHero(), build.getTalents());
        return all;
    }

    /** Replaces the hero's tree. An empty one is also an answer: the player took the points back. */
    public List<String> save(Long userId, Hero hero, List<String> talents) {
        List<String> chosen = talents == null ? List.of() : talents;
        if (!TalentTree.valid(hero, chosen)) throw new IllegalArgumentException("Invalid talent tree");
        TalentBuild build = builds.findByUserIdAndHero(userId, hero).orElseGet(TalentBuild::new);
        build.setUserId(userId);
        build.setHero(hero);
        build.setTalents(List.copyOf(chosen));
        return builds.save(build).getTalents();
    }
}
