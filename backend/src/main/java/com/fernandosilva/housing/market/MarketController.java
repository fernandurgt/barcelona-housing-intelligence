package com.fernandosilva.housing.market;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.util.List;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Official market activity (Open Data BCN notarial transactions, CC BY 4.0).
 * Counts exclude suppressed small cells, so totals are lower bounds.
 * This dataset contains no prices.
 */
@Validated
@RestController
@RequestMapping("/api/market")
public class MarketController {

    private final MarketService service;

    public MarketController(MarketService service) {
        this.service = service;
    }

    @GetMapping("/districts")
    List<DistrictMarketResponse> districts(
            @RequestParam @Min(2012) @Max(2100) int year,
            @RequestParam(required = false) @Min(1) @Max(99) Integer useTypeCode) {
        return service.districts(year, useTypeCode);
    }

    @GetMapping("/neighbourhoods")
    List<NeighbourhoodMarketResponse> neighbourhoods(
            @RequestParam @Min(2012) @Max(2100) int year,
            @RequestParam(required = false) @Min(1) @Max(99) Integer useTypeCode,
            @RequestParam(required = false) @Min(1) @Max(99) Integer districtCode,
            @RequestParam(defaultValue = "20") @Min(1) @Max(73) int limit) {
        return service.neighbourhoods(year, useTypeCode, districtCode, limit);
    }
}
