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

/** Without ADMIN_TEST_PASSWORD: the account the owner registered himself gets every item, password untouched. */
@SpringBootTest(properties = {
        "admin.test-account.username=" + TestAccountUnlockTest.NAME,
        "admin.test-account.password=",
})
class TestAccountUnlockTest {

    static final String NAME = "donoregistrado";

    @Autowired private UserRepository userRepository;
    @Autowired private UserService users;
    @Autowired private CosmeticCatalog catalog;
    @Autowired private CosmeticService cosmetics;
    @Autowired private AdminAccess admins;
    @Autowired private TestAccountSeeder seeder;

    @Test
    void theRegisteredAccountReceivesEveryItem() {
        User account = new User();
        account.setUsername(NAME);
        account.setPassword("hash-de-quem-registrou");
        account = userRepository.save(account);

        seeder.run(null);

        Long id = account.getId();
        assertThat(catalog.all().stream().filter(CosmeticItem::active)).extracting(CosmeticItem::id).allMatch(item -> cosmetics.owns(id, item));
        User after = users.findByUsername(NAME);
        assertThat(after.getPassword()).isEqualTo("hash-de-quem-registrou");
        assertThat(admins.isAdmin(after)).isFalse();
    }
}
