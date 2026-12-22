package com.neverlucky.login.service;

/**
 * The account has a new password (PasswordResetService). The sessions opened before it no longer
 * count (User.tokenVersion); OpenSockets closes their WebSockets and LoginAttempts forgets the wrong
 * passwords tried against the old one.
 */
public record PasswordChanged(Long userId, String username) {}
