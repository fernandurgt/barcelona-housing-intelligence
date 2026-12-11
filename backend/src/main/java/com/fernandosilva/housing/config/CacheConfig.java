package com.fernandosilva.housing.config;

import com.github.benmanes.caffeine.cache.Caffeine;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * In-process cache for market read endpoints.
 *
 * <p>The official source data changes monthly, so a one-hour TTL is far
 * fresher than the data while absorbing repeated dashboard/recruiter
 * traffic without touching PostgreSQL. Caffeine is deliberately local:
 * with multiple API instances each holds its own cache, which is fine for
 * read-only, slowly changing data and avoids operating Redis before a
 * measured need exists. See docs/scalability.md.
 */
@Configuration
@EnableCaching
public class CacheConfig {

    public static final String MARKET_DISTRICTS = "marketDistricts";
    public static final String MARKET_NEIGHBOURHOODS = "marketNeighbourhoods";

    private final Duration ttl;
    private final long maximumSize;

    public CacheConfig(
            @Value("${app.cache.market-ttl-seconds:3600}") long ttlSeconds,
            @Value("${app.cache.maximum-size:1000}") long maximumSize) {
        this.ttl = Duration.ofSeconds(Math.max(ttlSeconds, 1));
        this.maximumSize = Math.max(maximumSize, 1);
    }

    @Bean
    CacheManager cacheManager() {
        CaffeineCacheManager manager =
                new CaffeineCacheManager(MARKET_DISTRICTS, MARKET_NEIGHBOURHOODS);
        manager.setCaffeine(Caffeine.newBuilder()
                .expireAfterWrite(ttl)
                .maximumSize(maximumSize));
        return manager;
    }
}
