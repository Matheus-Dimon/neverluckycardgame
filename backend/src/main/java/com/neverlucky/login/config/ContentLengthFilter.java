package com.neverlucky.login.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.boot.autoconfigure.security.SecurityProperties;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.ContentCachingResponseWrapper;

import java.io.IOException;

/**
 * Gives each answer its size before it leaves, so that Tomcat compresses only those of
 * server.compression.min-response-size or more. Spring flushes a JSON answer as soon as it is
 * written: without this Tomcat never learns the size and compresses even a 40-byte answer, which
 * gzip only makes bigger. It sits outside Spring Security, so the answers of the security are
 * measured too, and stays off the WebSocket's paths, where SockJS streams.
 */
@Component
@Order(SecurityProperties.DEFAULT_FILTER_ORDER - 10)
public class ContentLengthFilter extends OncePerRequestFilter {

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return request.getServletPath().startsWith("/ws");
    }

    @Override
    protected boolean shouldNotFilterErrorDispatch() {
        return false; // an error page is an answer too
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        ContentCachingResponseWrapper measured = new ContentCachingResponseWrapper(response);
        chain.doFilter(request, measured);
        measured.copyBodyToResponse();
    }
}
