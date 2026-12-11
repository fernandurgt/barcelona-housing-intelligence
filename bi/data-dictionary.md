# BI data dictionary

All files are UTF-8 CSV with header row, comma delimiter, dot decimal
separator — Power BI / Excel import-ready. Empty numeric cell = suppressed
or not applicable (never zero). See [ATTRIBUTION.md](ATTRIBUTION.md).

## fact_market_monthly.csv — 5,469 rows

Grain: year × month × district × neighbourhood × use type.

| Column | Type | Notes |
|---|---|---|
| `date_key` | date | First day of month; join to `dim_date[date]` |
| `year`, `month` | int | |
| `district_code`, `district_name` | int, text | 10 districts |
| `neighbourhood_code`, `neighbourhood_name` | int, text | 73 neighbourhoods |
| `use_type_code`, `use_type` | int, text | 1 = Residencial (default analysis scope) |
| `transactions` | int, nullable | Null when suppressed in source |
| `transactions_suppressed` | bool | True when source published `..` |
| `surface_m2` | decimal, nullable | Total transmitted surface for the cell |
| `surface_suppressed` | bool | |
| `paired_transactions`, `paired_surface_m2` | int/decimal, nullable | Populated only when both values are known; use these for weighted average surface |

## Dimension tables

- `dim_district.csv` (10 rows): `district_code`, `district_name`.
- `dim_neighbourhood.csv` (73 rows): codes/names + parent district.
- `dim_use_type.csv` (9 rows): `use_type_code`, `use_type`.
- `dim_date.csv` (24 rows): `date`, `year`, `month`, `year_month`.
  Mark as date table in Power BI if you add time-intelligence measures.

## Pre-aggregated tables (residential use only)

- `district_yearly.csv` (20 rows): year × district with `transactions`
  (known, lower bound), `paired_transactions`, `paired_surface_m2`,
  `avg_surface_m2_weighted`, `suppressed_cells`, `cells`,
  `share_of_city_pct`, `transactions_yoy_pct`.
- `neighbourhood_yearly.csv` (146 rows): same at neighbourhood grain,
  plus `city_rank` within year.
- `monthly_residential_by_district.csv` (240 rows): month × district
  residential series for trend visuals.

## Headline reconciliation (2026-12-11 run)

Known residential transactions: **15,581 (2024)** and **16,645 (2025)**,
matching the pipeline KPI summary exactly. Top district 2025: Eixample
(2,739; 16.46% of city; 108.67 m² weighted avg surface). Top
neighbourhood 2025: el Raval (688; rank 1). Suppressed transaction cells
across all use types: 2,608 of 5,469.
