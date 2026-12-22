package com.neverlucky.login.controller;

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
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** One name is one account, whatever the capitals: "Admin" cannot be registered beside "admin". */
@SpringBootTest
class UsernameCaseTest {

    @Autowired private WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter security;
    @Autowired private UserService users;

    private MockMvc http;

    @BeforeEach
    void client() {
        http = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
    }

    private int register(String username) throws Exception {
        return http.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"senha-forte-1\"}"))
                .andReturn().getResponse().getStatus();
    }

    @Test
    void theSameNameWithOtherCapitalsIsTaken() throws Exception {
        String name = "caso" + UUID.randomUUID().toString().substring(0, 8);

        assertThat(register(name)).isEqualTo(201);
        assertThat(register(name.toUpperCase())).isEqualTo(409);
        assertThat(register(Character.toUpperCase(name.charAt(0)) + name.substring(1))).isEqualTo(409);
        assertThat(register(name)).isEqualTo(409);

        assertThat(users.findByUsername(name.toUpperCase())).isNull();
    }

    @Test
    void aDifferentNameStillRegisters() throws Exception {
        String name = "Caso" + UUID.randomUUID().toString().substring(0, 8);

        assertThat(register(name)).isEqualTo(201);
        assertThat(register(name + "x")).isEqualTo(201);
    }
}
