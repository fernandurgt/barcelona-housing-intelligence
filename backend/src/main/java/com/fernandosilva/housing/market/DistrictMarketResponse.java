package com.fernandosilva.housing.market;

import java.math.BigDecimal;

public record DistrictMarketResponse(
        int year,
        int districtCode,
        String districtName,
        int useTypeCode,
        String useType,
        Long knownTransactions,
        long suppressedCells,
        BigDecimal avgSurfaceM2PerTransaction) {
}
