# KPI Dictionary

Grain for listing KPIs: one valid, deduplicated property listing.

| KPI | Formula | Filters | Caveats |
|---|---|---|---|
| Listing count | Count of valid listings | After validation + dedupe | Synthetic sample is not market coverage |
| Median price | Median(`price_eur`) | Valid listings in scope | Sensitive to source mix and operation type |
| Median price/m² | Median(`price_eur / surface_m2`) | Valid listings, grouped by district | Surface definitions may differ by source |
| Mean rooms | Mean(`rooms`) | Valid listings with rooms present | Missing rooms excluded |
| Rejection rate | Rejected rows / input rows | Per ingestion run | Reasons are listed in quality report |
| Duplicate rate | Duplicate rows / input rows | Per ingestion run | Dedupe key is `external_id` in v0.1 |
| Completeness | Present required values / required values | Per ingestion run | Required: external_id, title, district, price, surface |

## Interpretation rules

- Never compare KPIs across sources without documenting source mix.
- Always report sample size next to medians.
- Label synthetic/demo data in every chart and screenshot.
