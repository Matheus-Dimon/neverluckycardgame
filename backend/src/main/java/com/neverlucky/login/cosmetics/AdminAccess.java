package com.neverlucky.login.cosmetics;

import com.neverlucky.login.model.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Who may grant and revoke items by hand: the accounts named in ADMIN_USERNAMES (comma-separated), and
 * nobody else. Empty, the default, means nobody. The owner's test account (TestAccountSeeder) is not an
 * admin for being it: its name is known to everyone, and a known name with power to give items must
 * not depend on one variable's password. Name the owner's real account here.
 *
 * The names are compared exactly as they were registered: "Admin" is another account than "admin",
 * so registering a name with other capitals never makes anyone an admin.
 */
@Component
public class AdminAccess {

    private final Set<String> admins;

    public AdminAccess(@Value("${admin.usernames:}") String usernames) {
        this.admins = Arrays.stream((usernames == null ? "" : usernames).split(","))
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
