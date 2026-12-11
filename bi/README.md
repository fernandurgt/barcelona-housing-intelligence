# BI package — Power BI & Excel

Import-ready BI layer over the official Open Data BCN market data
(2024–2025). No `.pbix` is committed: it cannot be authored on Linux,
and a binary would hide the model. Instead, this package lets you
build the dashboard in Power BI Desktop in ~15 minutes from versioned,
reviewable parts.

| File | Purpose |
|---|---|
| `data/fact_market_monthly.csv` | Fact table, 5,469 rows, monthly grain |
| `data/dim_*.csv` | Star-schema dimensions (district, neighbourhood, use type, date) |
| `data/district_yearly.csv` | Pre-aggregated residential KPIs by district/year |
| `data/neighbourhood_yearly.csv` | Same by neighbourhood, with city rank |
| `data/monthly_residential_by_district.csv` | Monthly residential series by district |
| `measures.dax` | Documented DAX measures (volume, weighted avg surface, YoY, share, rank, suppression) |
| `power-query.m` | Power Query M loaders (CSV + PostgreSQL variant) |
| `barcelona-housing-bi.xlsx` | Excel companion: KPI tables + pivot-ready fact |
| `data-dictionary.md` | Columns, grain, reconciliation |
| `ATTRIBUTION.md` | Source, CC BY 4.0 licence, caveats |

Build guide: [../docs/power-bi.md](../docs/power-bi.md).

Regenerate data after a new pipeline run: re-run the `open-data`
pipeline and re-aggregate; totals must reconcile with
`market_kpis.json` (2024: 15,581; 2025: 16,645 known residential
transactions in the 2026-12-11 run).
