package com.fernandosilva.housing.market;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.time.Duration;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Official market activity (Open Data BCN notarial transactions, CC BY 4.0).
 * Counts exclude suppressed small cells, so totals are lower bounds.
 * This dataset contains no prices.
 *
 * <p>Responses carry {@code Cache-Control: public, max-age=...} because the
 * source data changes monthly: browsers and CDNs may reuse them safely,
 * which is the cheapest scaling lever available. The server-side Caffeine
 * cache in {@link MarketService} covers cache misses behind that.
 */
@Validated
@RestController
@RequestMapping("/api/market")
public class MarketController {

    private final MarketService service;
    private final Duration cacheMaxAge;

    public MarketController(
            MarketService service,
            @Value("${app.cache.market-ttl-seconds:3600}") long cacheTtlSeconds) {
        this.service = service;
        this.cacheMaxAge = Duration.ofSeconds(Math.max(cacheTtlSeconds, 0));
    }

    @GetMapping("/districts")
    ResponseEntity<List<DistrictMarketResponse>> districts(
            @RequestParam @Min(2012) @Max(2100) int year,
            @RequestParam(required = false) @Min(1) @Max(99) Integer useTypeCode) {
        return cached(service.districts(year, useTypeCode));
    }

    @GetMapping("/neighbourhoods")
    ResponseEntity<List<NeighbourhoodMarketResponse>> neighbourhoods(
            @RequestParam @Min(2012) @Max(2100) int year,
            @RequestParam(required = false) @Min(1) @Max(99) Integer useTypeCode,
            @RequestParam(required = false) @Min(1) @Max(99) Integer districtCode,
            @RequestParam(defaultValue = "20") @Min(1) @Max(73) int limit) {
        return cached(service.neighbourhoods(year, useTypeCode, districtCode, limit));
    }

    private <T> ResponseEntity<T> cached(T body) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(cacheMaxAge).cachePublic())
                .body(body);
    }
}
