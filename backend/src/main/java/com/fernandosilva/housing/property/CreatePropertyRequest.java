package com.fernandosilva.housing.property;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import java.math.BigDecimal;
import java.time.Instant;

public record CreatePropertyRequest(
        @NotBlank String externalId,
        @NotBlank String title,
        @NotBlank String district,
        String neighbourhood,
        @NotNull @DecimalMin(value = "0.01") BigDecimal priceEur,
        @NotNull @DecimalMin(value = "0.01") BigDecimal surfaceM2,
        @PositiveOrZero Short rooms,
        @PositiveOrZero BigDecimal bathrooms,
        @NotBlank String propertyType,
        @NotBlank @Pattern(regexp = "SALE|RENT") String operation,
        @NotBlank String source,
        Instant listedAt) {
}
