package com.fernandosilva.housing.market;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MarketService {

    /** Open Data BCN use-type code 1 = Residencial. */
    static final int DEFAULT_USE_TYPE_CODE = 1;
    static final int MAX_LIMIT = 73;

    private final MarketRepository repository;

    public MarketService(MarketRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<DistrictMarketResponse> districts(int year, Integer useTypeCode) {
        return repository.districtYearly(year, useTypeCodeOrDefault(useTypeCode));
    }

    @Transactional(readOnly = true)
    public List<NeighbourhoodMarketResponse> neighbourhoods(
            int year, Integer useTypeCode, Integer districtCode, int limit) {
        int safeLimit = Math.min(Math.max(limit, 1), MAX_LIMIT);
        return repository.neighbourhoodYearly(
                year, useTypeCodeOrDefault(useTypeCode), districtCode, safeLimit);
    }

    private static int useTypeCodeOrDefault(Integer useTypeCode) {
        return useTypeCode == null ? DEFAULT_USE_TYPE_CODE : useTypeCode;
    }
}
