package com.neverlucky.login.controller;

import com.neverlucky.login.model.User;
import com.neverlucky.login.service.UserService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/** Wrong passwords for one account close it for a while, without letting a stranger lock its owner out. */
@SpringBootTest
class LoginLockoutTest {

    private static final String PASSWORD = "senha-certa-1";

    @Autowired private WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter security;
    @Autowired private UserService users;

    private MockMvc http;

    @BeforeEach
    void client() {
        http = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
    }

    private String registered() {
        String name = "lock" + UUID.randomUUID().toString().substring(0, 10);
        User user = new User();
        user.setUsername(name);
        user.setPassword(PASSWORD);
        users.register(user);
        return name;
    }

    /** From `address`, as Cloudflare tells it. */
    private int login(String username, String password, String address) throws Exception {
        return http.perform(post("/api/auth/login").header("CF-Connecting-IP", address)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andReturn().getResponse().getStatus();
    }

    @Test
    void fiveWrongPasswordsCloseTheAccountToThatAddressOnly() throws Exception {
        String name = registered();
        for (int i = 0; i < 5; i++) assertThat(login(name, "errada-" + i, "7.7.7.7")).isEqualTo(401);

        assertThat(login(name, PASSWORD, "7.7.7.7")).as("not even the right one, from there").isEqualTo(429);
        assertThat(login(name.toUpperCase(), "errada", "7.7.7.7")).as("whatever the capitals").isEqualTo(429);
        assertThat(login(name, PASSWORD, "8.8.8.8")).as("the owner, from home").isEqualTo(200);
    }

    @Test
    void manyAddressesTogetherCloseTheAccountForEveryone() throws Exception {
        String name = registered();
        for (int address = 0; address < 6; address++)
            for (int i = 0; i < 5; i++) login(name, "errada-" + i, "5.5.5." + address);

        assertThat(login(name, PASSWORD, "6.6.6.6")).isEqualTo(429);
    }

    @Test
    void aLoginThatWorksStartsTheCountOver() throws Exception {
        String name = registered();
        for (int i = 0; i < 4; i++) assertThat(login(name, "errada-" + i, "4.4.4.4")).isEqualTo(401);
        assertThat(login(name, PASSWORD, "4.4.4.4")).isEqualTo(200);
        for (int i = 0; i < 4; i++) assertThat(login(name, "errada-" + i, "4.4.4.4")).isEqualTo(401);
        assertThat(login(name, PASSWORD, "4.4.4.4")).isEqualTo(200);
    }
}
