package com.fernandosilva.housing.market;

import java.math.BigDecimal;

public record NeighbourhoodMarketResponse(
        int year,
        int districtCode,
        String districtName,
        int neighbourhoodCode,
        String neighbourhoodName,
        int useTypeCode,
        String useType,
        Long knownTransactions,
        long suppressedCells,
        BigDecimal avgSurfaceM2PerTransaction,
        long cityRank,
        BigDecimal shareOfCityPct) {
}
