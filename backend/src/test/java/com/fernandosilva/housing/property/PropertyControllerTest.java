package com.fernandosilva.housing.property;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

class PropertyControllerTest {

    @Test
    void createReturns201WithLocation() {
        PropertyService service = mock(PropertyService.class);
        PropertyController controller = new PropertyController(service);
        CreatePropertyRequest request = new CreatePropertyRequest(
                "synthetic-002", "Synthetic studio", "Gràcia", null,
                new BigDecimal("250000"), new BigDecimal("50"), (short) 1,
                BigDecimal.ONE, "APARTMENT", "SALE", "synthetic-sample", Instant.now());
        PropertyResponse created = new PropertyResponse(
                UUID.randomUUID(), request.externalId(), request.title(), request.district(), null,
                request.priceEur(), request.surfaceM2(), new BigDecimal("5000.00"), request.rooms(),
                request.bathrooms(), request.propertyType(), request.operation(), request.source(), request.listedAt());
        when(service.create(request)).thenReturn(created);

        ResponseEntity<PropertyResponse> response = controller.create(request);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(response.getHeaders().getLocation()).hasToString("/api/properties/" + created.id());
    }
}
