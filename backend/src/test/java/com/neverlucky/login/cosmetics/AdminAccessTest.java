package com.neverlucky.login.cosmetics;

import com.neverlucky.login.model.User;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** An admin is the account named in ADMIN_USERNAMES, written exactly as it was registered. */
class AdminAccessTest {

    private static User named(String username) {
        User user = new User();
        user.setUsername(username);
        return user;
    }

    @Test
    void anotherSpellingOfTheNameIsNotTheAdmin() {
        AdminAccess admins = new AdminAccess("admin, Dono", "admin", "");

        assertThat(admins.isAdmin(named("admin"))).isTrue();
        assertThat(admins.isAdmin(named("Dono"))).isTrue();
        assertThat(admins.isAdmin(named("Admin"))).isFalse();
        assertThat(admins.isAdmin(named("ADMIN"))).isFalse();
        assertThat(admins.isAdmin(named("dono"))).isFalse();
        assertThatThrownBy(() -> admins.require(named("Admin"))).isInstanceOf(SecurityException.class);
    }

    @Test
    void theTestAccountIsTheAdminOnlyByItsExactName() {
        AdminAccess admins = new AdminAccess("", "admin", "a-password");

        assertThat(admins.isAdmin(named("admin"))).isTrue();
        assertThat(admins.isAdmin(named("aDmin"))).isFalse();
    }
}
