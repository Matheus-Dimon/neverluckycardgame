package com.neverlucky.login.service;

import com.neverlucky.login.dto.RogueDTO;
import com.neverlucky.login.dto.RogueRequests;
import com.neverlucky.login.model.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
class RogueTest {

    @Autowired private UserService users;
    @Autowired private RogueService rogue;

    private Long player() {
        User user = new User();
        user.setUsername("g" + UUID.randomUUID().toString().substring(0, 12));
        user.setPassword("secret-123");
        return users.register(user).getId();
    }

    @Test
    void aRunGoesFloorByFloorAndEndsAtTheFirstDefeat() {
        Long ana = player();
        RogueDTO started = rogue.start(ana, new RogueRequests.Start("MAGE"));
        Long run = started.run().id();
        assertThat(started.run().floor()).isEqualTo(1);

        RogueDTO first = rogue.record(ana, new RogueRequests.Result(run, 1, true, 30, 4));
        assertThat(first.run().floor()).isEqualTo(2);
        assertThat(first.gained()).isEqualTo(ProgressService.points(1, 30, 4, 0));

        // The same floor twice, or one ahead, is refused
        assertThatThrownBy(() -> rogue.record(ana, new RogueRequests.Result(run, 1, true, 30, 4)))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> rogue.record(ana, new RogueRequests.Result(run, 3, true, 30, 4)))
                .isInstanceOf(IllegalArgumentException.class);

        rogue.record(ana, new RogueRequests.Result(run, 2, true, 10, 9));
        RogueDTO over = rogue.record(ana, new RogueRequests.Result(run, 3, false, 0, 7));
        assertThat(over.run()).isNull();
        assertThat(over.bestFloor()).isEqualTo(2);
        assertThat(over.best()).isEqualTo(ProgressService.points(1, 30, 4, 0) + ProgressService.points(2, 10, 9, 0));
        assertThat(over.position()).isNotNull();
        assertThatThrownBy(() -> rogue.record(ana, new RogueRequests.Result(run, 3, true, 5, 5)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void theRankingKeepsEachPlayersBestRunAndNobodyRecordsAnothersRun() {
        Long ana = player(), bia = player();
        Long weak = rogue.start(ana, new RogueRequests.Start("WARRIOR")).run().id();
        rogue.record(ana, new RogueRequests.Result(weak, 1, true, 1, 20));
        // A new run ends the old one where it was
        Long strong = rogue.start(ana, new RogueRequests.Start("ARCHER")).run().id();
        rogue.record(ana, new RogueRequests.Result(strong, 1, true, 50, 3));
        RogueDTO mine = rogue.record(ana, new RogueRequests.Result(strong, 2, true, 50, 3));

        assertThat(mine.ranking().stream().filter(e -> e.username().equals(users.findById(ana).orElseThrow().getUsername()))).hasSize(1);
        assertThat(mine.best()).isEqualTo(ProgressService.points(1, 50, 3, 0) + ProgressService.points(2, 50, 3, 0));
        assertThatThrownBy(() -> rogue.record(bia, new RogueRequests.Result(strong, 3, true, 50, 3)))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> rogue.start(bia, new RogueRequests.Start("DRAGON")))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(rogue.abandon(ana).run()).isNull();
    }
}
