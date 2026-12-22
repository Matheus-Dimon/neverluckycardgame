package com.neverlucky.login.service;

import com.neverlucky.login.dto.UserDTO;
import com.neverlucky.login.model.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** The search for players finds names, not the whole list of players. */
@SpringBootTest
class FriendSearchTest {

    @Autowired private FriendService friends;
    @Autowired private UserService users;

    private User player(String name) {
        User user = new User();
        user.setUsername(name);
        user.setPassword("senha-forte-1");
        return users.register(user);
    }

    private static String tag() {
        return UUID.randomUUID().toString().replace("-", "").substring(0, 8);
    }

    @Test
    void lessThanThreeLettersFindsNobody() {
        User me = player("me" + tag());
        String tag = tag();
        player("ab" + tag);

        assertThat(friends.searchUsers("a", me)).isEmpty();
        assertThat(friends.searchUsers("ab", me)).isEmpty();
        assertThat(friends.searchUsers("  ab  ", me)).as("spaces are not letters").isEmpty();
        assertThat(friends.searchUsers("ab" + tag.substring(0, 1), me)).extracting(UserDTO::getUsername).contains("ab" + tag);
    }

    @Test
    void wildcardsAreJustCharacters() {
        User me = player("me" + tag());
        String tag = tag();
        player("lit_" + tag);
        player("litx" + tag);
        player("pct%" + tag);

        assertThat(friends.searchUsers("%%%", me)).as("not everybody").isEmpty();
        assertThat(friends.searchUsers("___", me)).as("not every name of 3 letters or more").isEmpty();
        assertThat(friends.searchUsers("lit_" + tag, me)).extracting(UserDTO::getUsername).containsExactly("lit_" + tag);
        assertThat(friends.searchUsers("pct%" + tag, me)).extracting(UserDTO::getUsername).containsExactly("pct%" + tag);
        assertThat(friends.searchUsers("t%" + tag.substring(0, 3), me)).extracting(UserDTO::getUsername).containsExactly("pct%" + tag);
    }

    @Test
    void atMostTwentyPlayersComeBack() {
        User me = player("me" + tag());
        String tag = tag();
        for (int i = 0; i < 25; i++) player("many" + tag + i);

        assertThat(friends.searchUsers("many" + tag, me)).hasSize(20);
        assertThat(friends.searchUsers("  many" + tag + "7  ", me)).extracting(UserDTO::getUsername).containsExactly("many" + tag + "7");
    }

    @Test
    void theSearcherIsNotAmongTheResults() {
        String tag = tag();
        User me = player("self" + tag);
        player("self" + tag + "x");

        assertThat(friends.searchUsers("self" + tag, me)).extracting(UserDTO::getUsername).containsExactly("self" + tag + "x");
    }
}
