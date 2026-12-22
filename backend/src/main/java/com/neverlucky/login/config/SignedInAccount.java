package com.neverlucky.login.config;

import com.neverlucky.login.model.User;
import org.springframework.security.core.Authentication;

import java.util.Collections;
import java.util.function.Function;

/**
 * Who made the request, as the token check read them (TokenAuthentication): the controllers take
 * the account from here instead of reading it again from the database. It lives only as long as
 * the request (the server keeps no session between requests), and it is a copy outside any
 * transaction: fine to read. Whatever changes the account reads it again inside the transaction
 * that saves it (AccountService, NicknameService), so a copy from the start of the request never
 * undoes a change made meanwhile.
 */
public class SignedInAccount extends org.springframework.security.core.userdetails.User {

    private final transient User account;

    SignedInAccount(User account) {
        super(account.getUsername(), account.getPassword(), Collections.emptyList());
        this.account = account;
    }

    /**
     * The account of the request: the one the token check read or, for an authentication made
     * another way (the tests make some by hand), the one with that name, read now. Null without an
     * authentication or without such an account.
     */
    public static User of(Authentication auth, Function<String, User> read) {
        if (auth == null) return null;
        if (auth.getPrincipal() instanceof SignedInAccount signedIn) return signedIn.account;
        return read.apply(auth.getName());
    }
}
