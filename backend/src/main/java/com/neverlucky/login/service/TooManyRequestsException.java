package com.neverlucky.login.service;

/** Too many of something in too short a time: HTTP 429 (GlobalExceptionHandler). */
public class TooManyRequestsException extends RuntimeException {

    public TooManyRequestsException(String message) {
        super(message);
    }
}
