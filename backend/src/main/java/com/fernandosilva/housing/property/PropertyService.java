package com.fernandosilva.housing.property;

import com.fernandosilva.housing.common.ResourceNotFoundException;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PropertyService {

    private final PropertyRepository repository;

    public PropertyService(PropertyRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public Page<PropertyResponse> list(String district, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        PageRequest pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "listedAt"));
        return repository.search(blankToNull(district), pageable).map(PropertyResponse::from);
    }

    @Transactional(readOnly = true)
    public PropertyResponse get(UUID id) {
        return repository.findByIdAndDeletedAtIsNull(id)
                .map(PropertyResponse::from)
                .orElseThrow(() -> new ResourceNotFoundException("Property not found: " + id));
    }

    @Transactional
    public PropertyResponse create(CreatePropertyRequest request) {
        Property property = new Property(
                request.externalId().trim(),
                request.title().trim(),
                request.district().trim(),
                blankToNull(request.neighbourhood()),
                request.priceEur(),
                request.surfaceM2(),
                request.rooms(),
                request.bathrooms(),
                request.propertyType().trim(),
                request.operation(),
                request.source().trim(),
                request.listedAt());
        return PropertyResponse.from(repository.save(property));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
