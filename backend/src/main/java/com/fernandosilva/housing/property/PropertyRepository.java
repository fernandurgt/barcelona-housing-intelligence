package com.fernandosilva.housing.property;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PropertyRepository extends JpaRepository<Property, UUID> {

    Optional<Property> findByIdAndDeletedAtIsNull(UUID id);

    @Query("""
            SELECT p FROM Property p
            WHERE p.deletedAt IS NULL
              AND (:district IS NULL OR LOWER(p.district) = LOWER(:district))
            """)
    Page<Property> search(@Param("district") String district, Pageable pageable);
}
