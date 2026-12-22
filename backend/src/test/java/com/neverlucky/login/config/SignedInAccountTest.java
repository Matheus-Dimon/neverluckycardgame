package com.neverlucky.login.config;

import com.neverlucky.login.model.User;
import com.neverlucky.login.repository.UserRepository;
import com.neverlucky.login.service.AccountService;
import com.neverlucky.login.service.UserService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The account of a request is read once, by the token check, and the controllers use that one
 * (SignedInAccount). A change to the account is made on the account as it is now, never on that
 * copy from the start of the request.
 */
@SpringBootTest
class SignedInAccountTest {

    private static final List<String> ROUTES = List.of(
            "/api/auth/me", "/api/account", "/api/game/active", "/api/friends/list", "/api/progress/ranked");

    @MockitoSpyBean private UserRepository userRepository;
    @Autowired private WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter security;
    @Autowired private UserService users;
    @Autowired private AccountService accounts;
    @Autowired private JwtUtil jwt;
    @Autowired private TransactionTemplate transaction;

    private MockMvc http;
    private String name;

    @BeforeEach
    void signUp() {
        http = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
        name = "s" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        User user = new User();
        user.setUsername(name);
        user.setPassword("secret-123");
        users.register(user);
    }

    @Test
    void aRequestReadsItsAccountOnce() throws Exception {
        String token = jwt.generateToken(name, users.findByUsername(name).getTokenVersion());
        for (String route : ROUTES) {
            clearInvocations(userRepository);
            http.perform(get(route).header("Authorization", "Bearer " + token)).andExpect(status().isOk());
            verify(userRepository, times(1).description(route)).findByUsername(name);
        }
    }

    @Test
    void aChangeToTheAccountIsNeverMadeOnAnOldCopy() {
        User copy = users.findByUsername(name); // as the request read it, at its start
        String nickname = "N" + name.substring(1, 10);
        // Meanwhile another request changes the account
        transaction.executeWithoutResult(tx -> userRepository.findById(copy.getId()).orElseThrow().setNickname(nickname));

        accounts.changeEmail(copy, name + "@mail.com", "secret-123");

        User now = users.findByUsername(name);
        assertThat(now.getEmail()).isEqualTo(name + "@mail.com");
        assertThat(now.getNickname()).as("the change made meanwhile stays").isEqualTo(nickname);
    }
}
