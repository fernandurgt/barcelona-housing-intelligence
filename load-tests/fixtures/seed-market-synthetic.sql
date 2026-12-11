-- SYNTHETIC load-test fixture. NOT official data, NOT market evidence.
-- Generates a realistic grain (12 months x 10 districts x 7 neighbourhoods
-- x residential use type = 840 rows for 2025) so the load-test workflow can
-- exercise the real views/endpoints without depending on the live
-- Open Data BCN API. Idempotent: safe to re-run.

INSERT INTO market_transactions_monthly (
    year, month, district_code, district_name,
    neighbourhood_code, neighbourhood_name,
    use_type_code, use_type,
    transactions, transactions_suppressed,
    surface_m2, surface_suppressed,
    source_dataset
)
SELECT
    2025,
    month,
    district,
    'District ' || district,
    district * 10 + neighbourhood,
    'Neighbourhood ' || district || '-' || neighbourhood,
    1,
    'Residencial',
    20 + ((district * 31 + neighbourhood * 17 + month * 7) % 180),
    FALSE,
    (20 + ((district * 31 + neighbourhood * 17 + month * 7) % 180))
        * (65 + ((district * 13 + neighbourhood * 5) % 70)),
    FALSE,
    'synthetic-load-test-fixture'
FROM generate_series(1, 12) AS month
CROSS JOIN generate_series(1, 10) AS district
CROSS JOIN generate_series(1, 7) AS neighbourhood
ON CONFLICT (year, month, district_code, neighbourhood_code, use_type_code)
DO UPDATE SET
    transactions = EXCLUDED.transactions,
    surface_m2 = EXCLUDED.surface_m2,
    source_dataset = EXCLUDED.source_dataset,
    updated_at = now();
