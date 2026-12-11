package com.fernandosilva.housing.market;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;

class MarketControllerTest {

    @Test
    void districtsDelegatesToService() {
        MarketService service = mock(MarketService.class);
        MarketController controller = new MarketController(service);
        DistrictMarketResponse row = new DistrictMarketResponse(
                2025, 2, "Eixample", 1, "Residencial", 2739L, 1L, new BigDecimal("108.67"));
        when(service.districts(2025, null)).thenReturn(List.of(row));

        assertThat(controller.districts(2025, null)).containsExactly(row);
    }

    @Test
    void neighbourhoodsDelegatesToService() {
        MarketService service = mock(MarketService.class);
        MarketController controller = new MarketController(service);
        NeighbourhoodMarketResponse row = new NeighbourhoodMarketResponse(
                2025, 2, "Eixample", 7, "la Dreta de l'Eixample", 1, "Residencial",
                400L, 0L, new BigDecimal("110.00"), 1L, new BigDecimal("2.50"));
        when(service.neighbourhoods(2025, null, 2, 20)).thenReturn(List.of(row));

        assertThat(controller.neighbourhoods(2025, null, 2, 20)).containsExactly(row);
    }
}
