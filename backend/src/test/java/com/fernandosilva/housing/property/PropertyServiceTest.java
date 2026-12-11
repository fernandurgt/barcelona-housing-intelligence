package com.fernandosilva.housing.property;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.fernandosilva.housing.common.ResourceNotFoundException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class PropertyServiceTest {

    private final PropertyRepository repository = mock(PropertyRepository.class);
    private final PropertyService service = new PropertyService(repository);

    @Test
    void createComputesPricePerSquareMetre() {
        when(repository.save(any(Property.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PropertyResponse response = service.create(new CreatePropertyRequest(
                "synthetic-001",
                "Synthetic flat",
                "Eixample",
                "Dreta de l'Eixample",
                new BigDecimal("450000"),
                new BigDecimal("90"),
                (short) 3,
                new BigDecimal("2"),
                "APARTMENT",
                "SALE",
                "synthetic-sample",
                Instant.parse("2026-01-01T00:00:00Z")));

        assertThat(response.pricePerM2()).isEqualByComparingTo("5000.00");
        assertThat(response.district()).isEqualTo("Eixample");
    }

    @Test
    void getMissingPropertyThrowsNotFound() {
        UUID id = UUID.randomUUID();
        when(repository.findByIdAndDeletedAtIsNull(id)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.get(id))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
