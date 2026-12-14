package com.neverlucky.login.controller;

import com.neverlucky.login.config.JwtUtil;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.UserService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class LogoutTest {

    @Autowired private WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter security;
    @Autowired private UserService users;
    @Autowired private JwtUtil jwt;

    private MockMvc http;

    @BeforeEach
    void client() {
        http = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
    }

    @Test
    void leavingTheAccountMarksThePlayerOffline() throws Exception {
        String name = "u" + UUID.randomUUID().toString().substring(0, 12);
        User user = new User();
        user.setUsername(name);
        user.setPassword("secret-123");
        users.register(user);
        users.setOnlineStatus(name, true);

        http.perform(post("/api/auth/logout").header("Authorization", "Bearer " + jwt.generateToken(name)))
                .andExpect(status().isOk());

        assertThat(users.findByUsername(name).isOnline()).isFalse();
    }

    @Test
    void nobodyIsLoggedOutWithoutAValidToken() throws Exception {
        http.perform(post("/api/auth/logout")).andExpect(status().isUnauthorized());
        http.perform(post("/api/auth/logout").header("Authorization", "Bearer not-a-token"))
                .andExpect(status().isUnauthorized());
    }
}
