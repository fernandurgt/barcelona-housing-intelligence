package com.fernandosilva.housing.property;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.UUID;

public record PropertyResponse(
        UUID id,
        String externalId,
        String title,
        String district,
        String neighbourhood,
        BigDecimal priceEur,
        BigDecimal surfaceM2,
        BigDecimal pricePerM2,
        Short rooms,
        BigDecimal bathrooms,
        String propertyType,
        String operation,
        String source,
        Instant listedAt) {

    static PropertyResponse from(Property property) {
        BigDecimal pricePerM2 = property.getPriceEur()
                .divide(property.getSurfaceM2(), 2, RoundingMode.HALF_UP);
        return new PropertyResponse(
                property.getId(),
                property.getExternalId(),
                property.getTitle(),
                property.getDistrict(),
                property.getNeighbourhood(),
                property.getPriceEur(),
                property.getSurfaceM2(),
                pricePerM2,
                property.getRooms(),
                property.getBathrooms(),
                property.getPropertyType(),
                property.getOperation(),
                property.getSource(),
                property.getListedAt());
    }
}
