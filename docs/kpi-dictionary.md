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

## Official market KPIs (Open Data BCN, CC BY 4.0)

Grain: year × month × district × neighbourhood × use type. Source and
caveats: [data-sources.md](data-sources.md).

| KPI | Formula | Filters | Caveats |
|---|---|---|---|
| Known transactions | Sum of non-suppressed `transactions` cells | Year + use type (residential default) | Lower bound: suppressed cells and non-geolocated transactions excluded |
| Suppressed cells | Count of cells published as `..` | Same scope | Always report next to totals |
| Avg surface / transaction | Sum(surface) ÷ sum(transactions) over paired known cells only | Same scope | Mean, composition-sensitive; not a typical dwelling size |
| Neighbourhood city rank | `RANK()` over known transactions within year + use type | Yearly view | Ties share a rank; suppressed cells can affect order |
| Share of city % | Neighbourhood known transactions ÷ city known transactions × 100 | Yearly view | Denominator is also a lower bound |
