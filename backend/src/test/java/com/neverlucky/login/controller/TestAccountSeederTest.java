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

/** The owner's test account: made at start, owner of every cosmetic, and no admin. */
@SpringBootTest(properties = {
        "admin.test-account.username=" + TestAccountSeederTest.NAME,
        "admin.test-account.password=" + TestAccountSeederTest.PASSWORD,
})
class TestAccountSeederTest {

    static final String NAME = "donodostestes";
    static final String PASSWORD = "senha-longa-so-do-teste-1";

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
        // Its name is public: only ADMIN_USERNAMES makes an admin
        assertThat(admins.isAdmin(account)).isFalse();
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

    @Test
    void aShortPasswordIsIgnoredAndTheAccountKeepsItsOwn() {
        String name = "donosenhacurta";
        String own = "a-senha-que-ele-escolheu";
        User registered = new User();
        registered.setUsername(name);
        registered.setPassword(own);
        users.register(registered);

        String tooShort = "x".repeat(TestAccountSeeder.MIN_PASSWORD - 1);
        new TestAccountSeeder(userRepository, catalog, cosmetics, name, tooShort).run(null);

        assertThat(users.authenticate(name, tooShort)).isFalse();
        assertThat(users.authenticate(name, own)).isTrue();
        // It still gets the items, as an account registered by the owner without the variable
        User account = users.findByUsername(name);
        assertThat(catalog.all().stream().filter(CosmeticItem::active)).extracting(CosmeticItem::id).allMatch(id -> cosmetics.owns(account.getId(), id));
    }

    @Test
    void aShortPasswordDoesNotMakeTheAccount() {
        String name = "donosemconta";

        new TestAccountSeeder(userRepository, catalog, cosmetics, name, "curta-demais").run(null);

        assertThat(users.findByUsername(name)).isNull();
    }
}
