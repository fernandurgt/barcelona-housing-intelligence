package com.fernandosilva.housing.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Clock;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Lightweight per-IP token-bucket rate limiter for the public API.
 *
 * <p>No external service: buckets live in memory, which is correct for a
 * single-instance deployment and a deliberate trade-off (limits are per
 * instance if the API is replicated; a shared limiter such as Redis or the
 * platform gateway becomes worthwhile only then). Health checks and CORS
 * preflight requests are exempt so monitoring and browsers never trip it.
 *
 * <p>Client IP comes from the socket by default. {@code X-Forwarded-For}
 * is only honoured when explicitly enabled, because trusting it blindly
 * lets any client spoof its bucket key.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class RateLimitFilter extends OncePerRequestFilter {

    /** Hard cap on tracked IPs so the map itself cannot grow unbounded. */
    static final int MAX_TRACKED_CLIENTS = 10_000;

    private final boolean enabled;
    private final int requestsPerMinute;
    private final boolean trustForwardedFor;
    private final Clock clock;
    private final ConcurrentHashMap<String, TokenBucket> buckets = new ConcurrentHashMap<>();

    @Autowired
    public RateLimitFilter(
            @Value("${app.rate-limit.enabled:true}") boolean enabled,
            @Value("${app.rate-limit.requests-per-minute:120}") int requestsPerMinute,
            @Value("${app.rate-limit.trust-forwarded-for:false}") boolean trustForwardedFor) {
        this(enabled, requestsPerMinute, trustForwardedFor, Clock.systemUTC());
    }

    RateLimitFilter(
            boolean enabled, int requestsPerMinute, boolean trustForwardedFor, Clock clock) {
        this.enabled = enabled;
        this.requestsPerMinute = Math.max(requestsPerMinute, 1);
        this.trustForwardedFor = trustForwardedFor;
        this.clock = clock;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !enabled
                || HttpMethod.OPTIONS.matches(request.getMethod())
                || "/actuator/health".equals(request.getRequestURI());
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        TokenBucket bucket = bucketFor(clientKey(request));
        long retryAfterSeconds = bucket.tryConsume(clock.millis(), requestsPerMinute);
        if (retryAfterSeconds > 0) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setHeader("Retry-After", Long.toString(retryAfterSeconds));
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write(
                    "{\"error\":\"rate_limited\",\"message\":\"Too many requests; retry later.\"}");
            return;
        }
        chain.doFilter(request, response);
    }

    private TokenBucket bucketFor(String key) {
        if (buckets.size() >= MAX_TRACKED_CLIENTS && !buckets.containsKey(key)) {
            long now = clock.millis();
            buckets.entrySet().removeIf(entry -> entry.getValue().isStale(now));
        }
        return buckets.computeIfAbsent(key, ignored -> new TokenBucket(requestsPerMinute));
    }

    private String clientKey(HttpServletRequest request) {
        if (trustForwardedFor) {
            String forwarded = request.getHeader("X-Forwarded-For");
            if (forwarded != null && !forwarded.isBlank()) {
                return forwarded.split(",")[0].trim();
            }
        }
        return request.getRemoteAddr();
    }

    /** Token bucket refilled continuously at requestsPerMinute / 60s. */
    static final class TokenBucket {

        private final double capacity;
        private double tokens;
        private long lastRefillMillis;
        private final AtomicLong lastSeenMillis = new AtomicLong();

        TokenBucket(int requestsPerMinute) {
            this.capacity = requestsPerMinute;
            this.tokens = requestsPerMinute;
        }

        /** Returns 0 when allowed, otherwise seconds to wait for one token. */
        synchronized long tryConsume(long nowMillis, int requestsPerMinute) {
            lastSeenMillis.set(nowMillis);
            if (lastRefillMillis == 0) {
                lastRefillMillis = nowMillis;
            }
            double refillPerMillis = requestsPerMinute / 60_000.0;
            tokens = Math.min(
                    capacity, tokens + (nowMillis - lastRefillMillis) * refillPerMillis);
            lastRefillMillis = nowMillis;
            if (tokens >= 1.0) {
                tokens -= 1.0;
                return 0;
            }
            double missing = 1.0 - tokens;
            return Math.max(1, (long) Math.ceil(missing / refillPerMillis / 1000.0));
        }

        boolean isStale(long nowMillis) {
            return nowMillis - lastSeenMillis.get() > 10 * 60_000L;
        }
    }
}
