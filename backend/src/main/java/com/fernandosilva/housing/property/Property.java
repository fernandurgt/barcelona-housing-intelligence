package com.fernandosilva.housing.property;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "properties")
public class Property {

    @Id
    private UUID id;

    @Column(name = "external_id", nullable = false, unique = true)
    private String externalId;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false)
    private String district;

    private String neighbourhood;

    @Column(name = "price_eur", nullable = false)
    private BigDecimal priceEur;

    @Column(name = "surface_m2", nullable = false)
    private BigDecimal surfaceM2;

    private Short rooms;
    private BigDecimal bathrooms;

    @Column(name = "property_type", nullable = false)
    private String propertyType;

    @Column(nullable = false)
    private String operation;

    @Column(nullable = false)
    private String source;

    @Column(name = "listed_at")
    private Instant listedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    protected Property() {
    }

    public Property(String externalId, String title, String district, String neighbourhood,
                    BigDecimal priceEur, BigDecimal surfaceM2, Short rooms, BigDecimal bathrooms,
                    String propertyType, String operation, String source, Instant listedAt) {
        this.id = UUID.randomUUID();
        this.externalId = externalId;
        this.title = title;
        this.district = district;
        this.neighbourhood = neighbourhood;
        this.priceEur = priceEur;
        this.surfaceM2 = surfaceM2;
        this.rooms = rooms;
        this.bathrooms = bathrooms;
        this.propertyType = propertyType;
        this.operation = operation;
        this.source = source;
        this.listedAt = listedAt;
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
    }

    public UUID getId() { return id; }
    public String getExternalId() { return externalId; }
    public String getTitle() { return title; }
    public String getDistrict() { return district; }
    public String getNeighbourhood() { return neighbourhood; }
    public BigDecimal getPriceEur() { return priceEur; }
    public BigDecimal getSurfaceM2() { return surfaceM2; }
    public Short getRooms() { return rooms; }
    public BigDecimal getBathrooms() { return bathrooms; }
    public String getPropertyType() { return propertyType; }
    public String getOperation() { return operation; }
    public String getSource() { return source; }
    public Instant getListedAt() { return listedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public Instant getDeletedAt() { return deletedAt; }
}
