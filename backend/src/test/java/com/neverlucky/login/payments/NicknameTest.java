package com.neverlucky.login.payments;

import com.neverlucky.login.config.JwtUtil;
import com.neverlucky.login.model.User;
import com.neverlucky.login.service.AccountService;
import com.neverlucky.login.service.EmailService;
import com.neverlucky.login.service.FriendService;
import com.neverlucky.login.service.ModerationService;
import com.neverlucky.login.service.NicknameService;
import com.neverlucky.login.service.UserService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The name the others see: at sign-up, the free first choice, the bought changes, and who may have which. */
@SpringBootTest(properties = {"payments.provider=fake", "shop.purchases-enabled=true"})
class NicknameTest {

    @Autowired private WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") private Filter security;
    @Autowired private UserService users;
    @Autowired private NicknameService nicknames;
    @Autowired private FriendService friends;
    @Autowired private ModerationService moderation;
    @Autowired private AccountService accounts;
    @Autowired private OrderService orderService;
    @Autowired private JwtUtil jwt;
    @MockitoBean private EmailService email;

    private MockMvc http;

    @BeforeEach
    void client() { http = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build(); }

    @Test
    void signingUpWithANicknameShowsItAndHidesTheUsername() throws Exception {
        String login = name("login"), nick = "Dona " + name("N");
        signUp(login, nick).andExpect(status().isCreated());
        http.perform(get("/api/auth/me").header("Authorization", "Bearer " + jwt.generateToken(login)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.username").value(login)).andExpect(jsonPath("$.nickname").value(nick));

        User other = user(name("seeker"));
        assertThat(friends.searchUsers(nick.toLowerCase(), other)).singleElement().satisfies(found -> assertThat(found.getUsername()).isEqualTo(nick));
        assertThat(friends.searchUsers(login, other)).as("the login name is not shown nor searched").isEmpty();
        moderation.block(other, nick);
        assertThat(moderation.blockedBy(other)).containsExactly(nick);
        moderation.unblock(other, nick);
        assertThat(moderation.blockedBy(other)).isEmpty();
        assertThatThrownBy(() -> moderation.block(other, login)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void withoutOneTheUsernameIsSeenAndTheFirstChoiceIsFree() {
        User ana = user(name("ana"));
        assertThat(nicknames.status(ana)).isEqualTo(new NicknameService.Status(ana.getUsername(), false, 0));
        String first = name("Primeira");
        assertThat(nicknames.choose(ana.getId(), first)).isEqualTo(new NicknameService.Status(first, true, 0));
        assertThatThrownBy(() -> nicknames.choose(ana.getId(), name("outra"))).hasMessage("No nickname change available");
    }

    @Test
    void aPaidOrderIsOneChangeAndARefundTakesItBackOnlyIfUnspent() {
        User bia = user(name("bia"));
        nicknames.choose(bia.getId(), name("Um"));
        ShopOrder order = buy(bia);
        assertThat(nicknames.status(fresh(bia)).changes()).as("not before it is paid").isZero();
        orderService.apply(order.getId(), PixProvider.Status.PAID, "test");
        orderService.apply(order.getId(), PixProvider.Status.PAID, "the same notice again");
        assertThat(nicknames.status(fresh(bia)).changes()).isEqualTo(1);

        String second = name("Dois");
        assertThat(nicknames.choose(bia.getId(), second)).isEqualTo(new NicknameService.Status(second, true, 0));
        assertThatThrownBy(() -> nicknames.choose(bia.getId(), name("Tres"))).isInstanceOf(IllegalStateException.class);

        ShopOrder another = buy(bia); // it can be bought again
        assertThat(another.getId()).isNotEqualTo(order.getId());
        assertThat(another.getAmountCents()).isEqualTo(990);
        orderService.apply(another.getId(), PixProvider.Status.PAID, "test");
        assertThat(nicknames.status(fresh(bia)).changes()).isEqualTo(1);
        orderService.apply(another.getId(), PixProvider.Status.REFUNDED, "test");
        assertThat(nicknames.status(fresh(bia)).changes()).isZero();
    }

    @Test
    void oneNameIsAlwaysOnePlayer() throws Exception {
        User caio = user(name("caio"));
        String nick = name("Unico");
        nicknames.choose(caio.getId(), nick);
        User eva = user(name("eva"));
        for (String taken : new String[]{nick, nick.toUpperCase(), caio.getUsername()}) {
            assertThatThrownBy(() -> nicknames.choose(eva.getId(), taken)).as(taken).hasMessage("Nickname already in use");
        }
        signUp(nick.toLowerCase(), null).andExpect(status().isConflict());
        signUp(name("novo"), nick).andExpect(status().isConflict());
        assertThat(nicknames.choose(eva.getId(), eva.getUsername()).name()).as("her own username is hers").isEqualTo(eva.getUsername());
    }

    @Test
    void namesThatWouldDeceiveOrBreakAreRefused() {
        User leo = user(name("leo"));
        for (String bad : new String[]{null, "", "ab", "x".repeat(21), "dois  espaços", "<b>oi</b>", "a/b/c", "vírgula, não", "linha\nnova", "Bot Morgana", "ADMIN", "deleted_7", "аdmin1"}) {
            assertThatThrownBy(() -> nicknames.choose(leo.getId(), bad)).as(String.valueOf(bad)).isInstanceOf(IllegalArgumentException.class);
        }
        assertThat(nicknames.choose(leo.getId(), "  José da Silva 9 ").name()).isEqualTo("José da Silva 9");
    }

    @Test
    void deletingTheAccountFreesTheName() {
        User rui = user(name("rui"));
        String nick = name("Livre");
        nicknames.choose(rui.getId(), nick);
        accounts.delete(fresh(rui), "password-123", rui.getUsername());
        assertThat(fresh(rui).getPublicName()).startsWith(AccountService.DELETED_PREFIX);
        User sol = user(name("sol"));
        assertThat(nicknames.choose(sol.getId(), nick).name()).isEqualTo(nick);
    }

    private ShopOrder buy(User user) {
        return orderService.create(user, new OrderService.NewOrder(ProductCatalog.NICKNAME, "BRL", UUID.randomUUID().toString(), "a@mail.com"));
    }

    private ResultActions signUp(String username, String nickname) throws Exception {
        return http.perform(post("/api/auth/register").header("CF-Connecting-IP", "10.9." + (int) (Math.random() * 250) + "." + (int) (Math.random() * 250))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + username + "\",\"password\":\"password-123\"" + (nickname == null ? "" : ",\"nickname\":\"" + nickname + "\"") + "}"));
    }

    private User fresh(User user) { return users.findById(user.getId()).orElseThrow(); }

    private User user(String name) {
        User user = new User();
        user.setUsername(name);
        user.setPassword("password-123");
        return users.register(user);
    }

    private static String name(String prefix) { return prefix + UUID.randomUUID().toString().substring(0, 6); }
}
