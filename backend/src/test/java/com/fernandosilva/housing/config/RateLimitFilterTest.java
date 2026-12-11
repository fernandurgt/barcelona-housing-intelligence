package com.fernandosilva.housing.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import jakarta.servlet.FilterChain;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class RateLimitFilterTest {

    private static final Clock FIXED =
            Clock.fixed(Instant.parse("2026-12-11T18:00:00Z"), ZoneOffset.UTC);

    private MockHttpServletRequest request(String uri, String remoteAddr) {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", uri);
        request.setRemoteAddr(remoteAddr);
        return request;
    }

    @Test
    void allowsUpToLimitThenReturns429WithRetryAfter() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(true, 3, false, FIXED);
        FilterChain chain = mock(FilterChain.class);

        for (int i = 0; i < 3; i++) {
            MockHttpServletResponse response = new MockHttpServletResponse();
            filter.doFilter(request("/api/market/districts", "203.0.113.7"), response, chain);
            assertThat(response.getStatus()).isEqualTo(200);
        }

        MockHttpServletResponse blocked = new MockHttpServletResponse();
        filter.doFilter(request("/api/market/districts", "203.0.113.7"), blocked, chain);

        assertThat(blocked.getStatus()).isEqualTo(429);
        assertThat(blocked.getHeader("Retry-After")).isNotNull();
        assertThat(blocked.getContentAsString()).contains("rate_limited");
        verify(chain, times(3)).doFilter(
                org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any());
    }

    @Test
    void bucketsArePerClientIp() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(true, 1, false, FIXED);
        FilterChain chain = mock(FilterChain.class);

        filter.doFilter(request("/api/info", "203.0.113.1"), new MockHttpServletResponse(), chain);
        MockHttpServletResponse otherClient = new MockHttpServletResponse();
        filter.doFilter(request("/api/info", "203.0.113.2"), otherClient, chain);

        assertThat(otherClient.getStatus()).isEqualTo(200);
    }

    @Test
    void healthCheckAndDisabledFlagAreExempt() throws Exception {
        FilterChain chain = mock(FilterChain.class);

        RateLimitFilter enabled = new RateLimitFilter(true, 1, false, FIXED);
        for (int i = 0; i < 5; i++) {
            MockHttpServletResponse response = new MockHttpServletResponse();
            enabled.doFilter(request("/actuator/health", "203.0.113.9"), response, chain);
            assertThat(response.getStatus()).isEqualTo(200);
        }

        RateLimitFilter disabled = new RateLimitFilter(false, 1, false, FIXED);
        for (int i = 0; i < 5; i++) {
            MockHttpServletResponse response = new MockHttpServletResponse();
            disabled.doFilter(request("/api/market/districts", "203.0.113.9"), response, chain);
            assertThat(response.getStatus()).isEqualTo(200);
        }
    }
}
