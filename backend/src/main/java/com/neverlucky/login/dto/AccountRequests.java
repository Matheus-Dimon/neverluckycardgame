package com.neverlucky.login.dto;

import com.neverlucky.login.model.PlayerReport;

/** The small bodies of the account and moderation endpoints. */
public final class AccountRequests {
    private AccountRequests() {}

    public record ForgotPassword(String email) {}
    public record ChangeEmail(String email, String password) {}
    public record DeleteAccount(String password, String confirmUsername) {}
    public record Nickname(String nickname) {}
    public record Report(PlayerReport.Reason reason, String details) {}
}
