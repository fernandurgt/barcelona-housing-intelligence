-- Official Open Data BCN notarial transactions (CC BY 4.0).
-- Grain: year x month x district x neighbourhood x property use type.
-- Suppressed small counts ('..' in the source) are stored as NULL with an
-- explicit flag, never as zero. This dataset contains no prices.

ALTER TABLE ingestion_runs
    ADD COLUMN source_dataset VARCHAR(300),
    ADD COLUMN licence VARCHAR(120),
    ADD COLUMN retrieved_at TIMESTAMPTZ,
    ADD COLUMN metadata JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE market_transactions_monthly (
    year SMALLINT NOT NULL CHECK (year BETWEEN 2012 AND 2100),
    month SMALLINT NOT NULL CHECK (month BETWEEN 1 AND 12),
    district_code SMALLINT NOT NULL CHECK (district_code > 0),
    district_name VARCHAR(120) NOT NULL,
    neighbourhood_code SMALLINT NOT NULL CHECK (neighbourhood_code > 0),
    neighbourhood_name VARCHAR(160) NOT NULL,
    use_type_code SMALLINT NOT NULL CHECK (use_type_code > 0),
    use_type VARCHAR(80) NOT NULL,
    transactions INTEGER CHECK (transactions IS NULL OR transactions >= 0),
    transactions_suppressed BOOLEAN NOT NULL DEFAULT FALSE,
    surface_m2 NUMERIC(14,2) CHECK (surface_m2 IS NULL OR surface_m2 >= 0),
    surface_suppressed BOOLEAN NOT NULL DEFAULT FALSE,
    avg_surface_m2_per_transaction NUMERIC GENERATED ALWAYS AS (
        CASE
            WHEN transactions IS NOT NULL AND transactions > 0 AND surface_m2 IS NOT NULL
            THEN surface_m2 / transactions
        END
    ) STORED,
    source_dataset VARCHAR(300) NOT NULL,
    ingestion_run_id UUID REFERENCES ingestion_runs(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (year, month, district_code, neighbourhood_code, use_type_code),
    CHECK (NOT transactions_suppressed OR transactions IS NULL),
    CHECK (NOT surface_suppressed OR surface_m2 IS NULL)
);

CREATE INDEX idx_market_year_district_use
    ON market_transactions_monthly (year, district_code, use_type_code);

CREATE INDEX idx_market_year_neighbourhood_use
    ON market_transactions_monthly (year, neighbourhood_code, use_type_code);

-- District yearly summary. Known-cell totals are lower bounds because
-- suppressed cells contribute NULL. Average surface is paired: only cells
-- where both transactions and surface are known enter numerator/denominator.
CREATE VIEW market_district_yearly AS
SELECT
    year,
    district_code,
    district_name,
    use_type_code,
    use_type,
    SUM(transactions) AS known_transactions,
    COUNT(*) FILTER (WHERE transactions_suppressed) AS suppressed_cells,
    SUM(surface_m2) FILTER (
        WHERE transactions IS NOT NULL AND surface_m2 IS NOT NULL
    ) AS paired_surface_m2,
    SUM(transactions) FILTER (
        WHERE transactions IS NOT NULL AND surface_m2 IS NOT NULL
    ) AS paired_transactions,
    CASE
        WHEN SUM(transactions) FILTER (
                 WHERE transactions IS NOT NULL AND surface_m2 IS NOT NULL
             ) > 0
        THEN SUM(surface_m2) FILTER (
                 WHERE transactions IS NOT NULL AND surface_m2 IS NOT NULL
             )
             / SUM(transactions) FILTER (
                 WHERE transactions IS NOT NULL AND surface_m2 IS NOT NULL
             )
    END AS avg_surface_m2_per_transaction
FROM market_transactions_monthly
GROUP BY year, district_code, district_name, use_type_code, use_type;

-- Neighbourhood yearly ranking within year + use type, with city share.
CREATE VIEW market_neighbourhood_yearly_ranked AS
WITH yearly AS (
    SELECT
        year,
        district_code,
        district_name,
        neighbourhood_code,
        neighbourhood_name,
        use_type_code,
        use_type,
        SUM(transactions) AS known_transactions,
        COUNT(*) FILTER (WHERE transactions_suppressed) AS suppressed_cells,
        CASE
            WHEN SUM(transactions) FILTER (
                     WHERE transactions IS NOT NULL AND surface_m2 IS NOT NULL
                 ) > 0
            THEN SUM(surface_m2) FILTER (
                     WHERE transactions IS NOT NULL AND surface_m2 IS NOT NULL
                 )
                 / SUM(transactions) FILTER (
                     WHERE transactions IS NOT NULL AND surface_m2 IS NOT NULL
                 )
        END AS avg_surface_m2_per_transaction
    FROM market_transactions_monthly
    GROUP BY year, district_code, district_name,
             neighbourhood_code, neighbourhood_name, use_type_code, use_type
)
SELECT
    year,
    district_code,
    district_name,
    neighbourhood_code,
    neighbourhood_name,
    use_type_code,
    use_type,
    known_transactions,
    suppressed_cells,
    avg_surface_m2_per_transaction,
    RANK() OVER (
        PARTITION BY year, use_type_code
        ORDER BY known_transactions DESC NULLS LAST
    ) AS city_rank,
    CASE
        WHEN SUM(known_transactions) OVER (PARTITION BY year, use_type_code) > 0
        THEN ROUND(
            100.0 * known_transactions
            / SUM(known_transactions) OVER (PARTITION BY year, use_type_code),
            2
        )
    END AS share_of_city_pct
FROM yearly;
