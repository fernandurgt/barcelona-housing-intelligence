package com.fernandosilva.housing.config;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;

class CacheConfigTest {

    @Test
    void marketCachesExistAndStoreValues() {
        CacheManager manager = new CacheConfig(3600, 1000).cacheManager();

        Cache districts = manager.getCache(CacheConfig.MARKET_DISTRICTS);
        Cache neighbourhoods = manager.getCache(CacheConfig.MARKET_NEIGHBOURHOODS);

        assertThat(districts).isNotNull();
        assertThat(neighbourhoods).isNotNull();

        districts.put("2025:1", "cached");
        assertThat(districts.get("2025:1", String.class)).isEqualTo("cached");
        assertThat(districts.get("2024:1")).isNull();
    }
}
