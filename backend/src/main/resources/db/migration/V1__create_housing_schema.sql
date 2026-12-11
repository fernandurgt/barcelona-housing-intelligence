CREATE TABLE districts (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE
);

CREATE TABLE neighbourhoods (
    id BIGSERIAL PRIMARY KEY,
    district_id BIGINT NOT NULL REFERENCES districts(id),
    name VARCHAR(160) NOT NULL,
    UNIQUE (district_id, name)
);

CREATE TABLE properties (
    id UUID PRIMARY KEY,
    external_id VARCHAR(160) NOT NULL UNIQUE,
    title VARCHAR(300) NOT NULL,
    district VARCHAR(120) NOT NULL,
    neighbourhood VARCHAR(160),
    price_eur NUMERIC(14,2) NOT NULL CHECK (price_eur > 0),
    surface_m2 NUMERIC(10,2) NOT NULL CHECK (surface_m2 > 0),
    rooms SMALLINT CHECK (rooms IS NULL OR rooms >= 0),
    bathrooms NUMERIC(4,1) CHECK (bathrooms IS NULL OR bathrooms >= 0),
    property_type VARCHAR(60) NOT NULL,
    operation VARCHAR(30) NOT NULL CHECK (operation IN ('SALE', 'RENT')),
    source VARCHAR(120) NOT NULL,
    listed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_properties_district_price
    ON properties (district, price_eur)
    WHERE deleted_at IS NULL;

CREATE INDEX idx_properties_listed_at
    ON properties (listed_at DESC)
    WHERE deleted_at IS NULL;

CREATE TABLE ingestion_runs (
    id UUID PRIMARY KEY,
    source VARCHAR(160) NOT NULL,
    started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    finished_at TIMESTAMPTZ,
    input_rows INTEGER NOT NULL DEFAULT 0 CHECK (input_rows >= 0),
    accepted_rows INTEGER NOT NULL DEFAULT 0 CHECK (accepted_rows >= 0),
    rejected_rows INTEGER NOT NULL DEFAULT 0 CHECK (rejected_rows >= 0),
    status VARCHAR(30) NOT NULL CHECK (status IN ('RUNNING', 'SUCCEEDED', 'FAILED'))
);

CREATE TABLE data_quality_checks (
    id BIGSERIAL PRIMARY KEY,
    ingestion_run_id UUID REFERENCES ingestion_runs(id),
    check_name VARCHAR(160) NOT NULL,
    passed BOOLEAN NOT NULL,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE VIEW district_kpis AS
SELECT
    district,
    COUNT(*) AS listing_count,
    percentile_cont(0.5) WITHIN GROUP (ORDER BY price_eur) AS median_price_eur,
    percentile_cont(0.5) WITHIN GROUP (ORDER BY price_eur / surface_m2) AS median_price_per_m2
FROM properties
WHERE deleted_at IS NULL
GROUP BY district;
