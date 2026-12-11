package com.fernandosilva.housing.market;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;

class MarketServiceTest {

    private final MarketRepository repository = mock(MarketRepository.class);
    private final MarketService service = new MarketService(repository);

    @Test
    void districtsDefaultToResidentialUseType() {
        DistrictMarketResponse eixample = new DistrictMarketResponse(
                2025, 2, "Eixample", 1, "Residencial", 2739L, 1L, new BigDecimal("108.67"));
        when(repository.districtYearly(2025, 1)).thenReturn(List.of(eixample));

        List<DistrictMarketResponse> result = service.districts(2025, null);

        assertThat(result).containsExactly(eixample);
        verify(repository).districtYearly(2025, 1);
    }

    @Test
    void neighbourhoodLimitIsClamped() {
        when(repository.neighbourhoodYearly(2025, 1, null, 73)).thenReturn(List.of());

        service.neighbourhoods(2025, null, null, 500);

        verify(repository).neighbourhoodYearly(2025, 1, null, 73);
    }
}
