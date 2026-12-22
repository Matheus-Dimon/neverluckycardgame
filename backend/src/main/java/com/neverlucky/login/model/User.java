package com.neverlucky.login.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false, length = 50)
    private String username;

    /** The name the other players see; null until chosen, and then the username is seen. See NicknameService. */
    @Column(length = 20)
    private String nickname;

    /** The nickname in lowercase: unique whatever the capitals. */
    @Column(unique = true, length = 20)
    private String nicknameKey;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false)
    private boolean isOnline = false;

    /** To recover the password. Kept lowercase; optional. */
    @Column(unique = true, length = 254)
    private String email;

    /** Set when the player deleted the account: the row stays, anonymized (see AccountService). */
    private Instant deletedAt;

    /** An opponent played by the server in the ranked queue (see BotService). Nobody logs in as one. */
    @Column(nullable = false)
    private boolean bot = false;

    /**
     * Goes up by one with each new password; a login token issued with another number opens nothing
     * (see TokenAuthentication). Never written when the user is saved, only by
     * UserRepository.endSessions, so an older copy of the user saved later cannot set it back.
     */
    @Column(name = "token_version", nullable = false, updatable = false)
    private int tokenVersion = 0;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getNickname() { return nickname; }
    public void setNickname(String nickname) {
        this.nickname = nickname;
        this.nicknameKey = nickname == null ? null : nickname.toLowerCase(java.util.Locale.ROOT);
    }

    /** What everyone else sees, everywhere. The username stays between the player and the login. */
    public String getPublicName() { return nickname != null ? nickname : username; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public boolean isOnline() { return isOnline; }
    public void setOnline(boolean online) { isOnline = online; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public Instant getDeletedAt() { return deletedAt; }
    public void setDeletedAt(Instant deletedAt) { this.deletedAt = deletedAt; }

    public boolean isDeleted() { return deletedAt != null; }

    public boolean isBot() { return bot; }
    public void setBot(boolean bot) { this.bot = bot; }

    public int getTokenVersion() { return tokenVersion; }
}
