package com.neverlucky.login.config;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.net.Inet6Address;
import java.net.InetAddress;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Pattern;

/**
 * Who is calling, for the limits of attempts (RateLimitFilter, LoginAttempts).
 *
 * The Render URL is reached through Cloudflare, which writes the caller's address in
 * CF-Connecting-IP and replaces any value the caller sent. X-Forwarded-For is never read: its first
 * value is whatever the caller wrote, so a new one on each request used to give a new limit each time.
 * Without CF-Connecting-IP (local runs, tests) the address of the connection is the caller.
 *
 * An IPv6 caller is counted by its /64, the block one home or phone line receives: otherwise each of
 * its billions of addresses would have a limit of its own.
 */
public final class ClientIp {

    private static final Logger log = LoggerFactory.getLogger(ClientIp.class);
    static final String HEADER = "CF-Connecting-IP";
    /** Only digits, hex letters, dots and colons: an address, never a name to look up. */
    private static final Pattern LITERAL = Pattern.compile("^[0-9A-Fa-f:.]{2,45}$");
    private static final AtomicBoolean warned = new AtomicBoolean();

    private ClientIp() {}

    /** The key of the caller: an IPv4 address, or the /64 of an IPv6 one. */
    public static String of(HttpServletRequest request) {
        String header = request.getHeader(HEADER);
        if (header != null && LITERAL.matcher(header.trim()).matches()) return key(header.trim());
        if (request.getHeader("X-Forwarded-For") != null && warned.compareAndSet(false, true))
            log.warn("Requests come through a proxy without {}: every caller may share one limit of attempts", HEADER);
        return key(request.getRemoteAddr());
    }

    static String key(String address) {
        if (address == null || address.isEmpty()) return "unknown";
        if (address.indexOf(':') < 0 || !LITERAL.matcher(address).matches()) return address;
        try {
            InetAddress parsed = InetAddress.getByName(address); // a literal: parsed, never looked up
            if (!(parsed instanceof Inet6Address)) return parsed.getHostAddress(); // ::ffff:1.2.3.4
            byte[] bytes = parsed.getAddress();
            StringBuilder prefix = new StringBuilder();
            for (int i = 0; i < 8; i += 2)
                prefix.append(Integer.toHexString(((bytes[i] & 0xff) << 8) | (bytes[i + 1] & 0xff))).append(':');
            return prefix.append(":/64").toString();
        } catch (Exception notAnAddress) {
            return address;
        }
    }
}
