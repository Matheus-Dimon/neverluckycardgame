package com.neverlucky.login.controller;

import com.neverlucky.login.cosmetics.AdminAccess;
import com.neverlucky.login.cosmetics.CosmeticCatalog;
import com.neverlucky.login.cosmetics.CosmeticItem;
import com.neverlucky.login.cosmetics.CosmeticService;
import com.neverlucky.login.cosmetics.TestAccountSeeder;
import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import com.neverlucky.login.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.assertj.core.api.Assertions.assertThat;

/** The owner's test account: made at start, an admin, owner of every cosmetic. */
@SpringBootTest(properties = {
        "admin.test-account.username=" + TestAccountSeederTest.NAME,
        "admin.test-account.password=" + TestAccountSeederTest.PASSWORD,
})
class TestAccountSeederTest {

    static final String NAME = "donodostestes";
    static final String PASSWORD = "senha-so-do-teste";

    @Autowired private UserService users;
    @Autowired private UserRepository userRepository;
    @Autowired private CosmeticCatalog catalog;
    @Autowired private CosmeticService cosmetics;
    @Autowired private AdminAccess admins;
    @Autowired private TestAccountSeeder seeder;

    @Test
    void theAccountIsReadyWithEveryItem() {
        User account = users.findByUsername(NAME);
        assertThat(account).isNotNull();
        assertThat(users.authenticate(NAME, PASSWORD)).isTrue();
        assertThat(admins.isAdmin(account)).isTrue();
        // Every item still in the game; the card backs were retired and are given to nobody
        assertThat(catalog.all().stream().filter(CosmeticItem::active)).extracting(CosmeticItem::id).allMatch(id -> cosmetics.owns(account.getId(), id));
    }

    @Test
    void whoeverTookTheNameLosesItToTheOwnersPassword() {
        User account = users.findByUsername(NAME);
        account.setPassword("not-a-hash");
        userRepository.save(account);

        seeder.run(null);

        assertThat(users.authenticate(NAME, PASSWORD)).isTrue();
    }
}
