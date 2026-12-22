package com.neverlucky.login.cosmetics;

import com.neverlucky.login.model.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Who may grant and revoke items by hand: the accounts named in ADMIN_USERNAMES (comma-separated),
 * and the owner's test account when it is set up (TestAccountSeeder). Empty, the default, means nobody.
 *
 * The names are compared exactly as they were registered: "Admin" is another account than "admin",
 * so registering a name with other capitals never makes anyone an admin.
 */
@Component
public class AdminAccess {

    private final Set<String> admins;

    public AdminAccess(@Value("${admin.usernames:}") String usernames,
                       @Value("${admin.test-account.username:admin}") String testAccount,
                       @Value("${admin.test-account.password:}") String testPassword) {
        String all = testPassword == null || testPassword.isEmpty() ? usernames : usernames + "," + testAccount;
        this.admins = Arrays.stream(all.split(","))
                .map(String::trim)
                .filter(name -> !name.isEmpty())
                .collect(Collectors.toUnmodifiableSet());
    }

    public boolean isAdmin(User user) {
        return user != null && !user.isDeleted() && admins.contains(user.getUsername());
    }

    public void require(User user) {
        if (!isAdmin(user)) throw new SecurityException("Admins only");
    }
}
