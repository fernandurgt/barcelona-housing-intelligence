# Power BI dashboard — build guide

Goal: a publishable 3-page Power BI report over official Open Data BCN
housing transactions (2024–2025), built from the versioned package in
[`bi/`](../bi/README.md). Estimated build time in Power BI Desktop:
~15 minutes. Everything below is honest about limits: totals are
lower bounds (suppressed cells excluded), there is no price data, and
the attribution line must appear on every page.

## 1. Import

1. Open Power BI Desktop → **Get data → Text/CSV** and load, from
   `bi/data/`: `fact_market_monthly.csv`, `dim_district.csv`,
   `dim_neighbourhood.csv`, `dim_use_type.csv`, `dim_date.csv`.
   (Or paste the queries from `bi/power-query.m` via
   Transform data → New Source → Blank Query; fix `FolderPath`.)
2. In Power Query, confirm types: codes/years = Whole Number,
   `surface_m2`/`paired_surface_m2` = Decimal Number,
   `transactions_suppressed`/`surface_suppressed` = True/False,
   `date_key`/`date` = Date. Empty transaction cells must stay
   **null** — never replace with 0.
3. Close & Apply.

PostgreSQL variant: after `docker compose up` and a pipeline run with
`--load-postgres`, use Get Data → PostgreSQL database
(`localhost` / `housing`) and import the views
`market_district_yearly` and `market_neighbourhood_yearly_ranked`
instead of the pre-aggregated CSVs. Import mode is recommended for
the portfolio report.

## 2. Model (star schema)

```mermaid
erDiagram
    dim_date ||--o{ fact_market_monthly : date_key
    dim_district ||--o{ fact_market_monthly : district_code
    dim_neighbourhood ||--o{ fact_market_monthly : neighbourhood_code
    dim_use_type ||--o{ fact_market_monthly : use_type_code
    dim_district ||--o{ dim_neighbourhood : district_code
```

Relationships (single direction, dimension → fact):

- `dim_date[date]` → `fact_market_monthly[date_key]`
- `dim_district[district_code]` → `fact_market_monthly[district_code]`
- `dim_neighbourhood[neighbourhood_code]` → `fact_market_monthly[neighbourhood_code]`
- `dim_use_type[use_type_code]` → `fact_market_monthly[use_type_code]`

Hide code columns in report view; keep names. Optionally mark
`dim_date` as the date table (Table tools → Mark as date table).

## 3. Measures

Paste each measure from [`bi/measures.dax`](../bi/measures.dax)
(Modeling → New measure): `Transactions Known`,
`Transactions Residential`, `Avg Surface m2 Weighted`,
`Share of City %`, `District Rank`, `Neighbourhood Rank`,
`Transactions YoY %`, `Transactions per Month`, `Suppressed Cells`,
`Suppressed Share %`. Format % measures as percentage (1 decimal),
surface as number (1 decimal, suffix m² in titles).

## 4. Report pages

Common to all pages: slicers for **Year** and **Use type**
(default `Residencial`), title, and footer text box:
“Source: Ajuntament de Barcelona, Open Data BCN (CC BY 4.0).
Known-cell totals are lower bounds; suppressed small counts excluded.”

### Page 1 — Executive overview

- KPI cards: Transactions Residential (2025: 16,645),
  Transactions YoY % (+6.8% city), Avg Surface m2 Weighted,
  Suppressed Share %.
- Bar chart: transactions by district (Eixample first, 2,739).
- Line chart: transactions per month, 2024 vs 2025
  (`dim_date[year_month]` on axis, or the monthly CSV).
- Small table: district, transactions, share of city %, avg surface.

### Page 2 — District deep-dive

- District slicer (single select) + year slicer.
- Cards: transactions, share of city %, rank, avg surface,
  suppressed cells.
- Column chart: monthly transactions for the selected district.
- Bar chart: neighbourhoods of the district by transactions.
- Insight text box you write from the data, e.g. “Sarrià-Sant
  Gervasi averages 160.35 m² per transaction vs 70.59 m² in
  Nou Barris — a composition effect, not a typical flat size.”

### Page 3 — Neighbourhood ranking

- Table: neighbourhood, district, transactions, share of city %,
  city rank, avg surface; conditional formatting data bars on
  transactions. Top 2025: el Raval (688).
- Scatter: avg surface (x) vs transactions (y), one point per
  neighbourhood, district as legend.
- Map visual only if you add coordinates later — do not fake geography.

Formatting: one accent colour + greys, data labels on bars, axis
titles with units, no 3D, no pie charts. Every number traceable to
`bi/data-dictionary.md`.

## 5. Publish

1. Save as `barcelona-housing-intelligence.pbix` locally (do not
   commit the binary unless you decide to; the model is reproducible
   from `bi/`).
2. **Publish** to Power BI Service (free account works for personal
   workspace). Check the report renders and slicers filter.
3. For a public portfolio link you need “Publish to web”, which
   requires the tenant setting to allow it; if blocked, screenshots
   + the Excel companion carry the evidence. Never publish data you
   would not show publicly — this dataset is open data, so it is fine.

## 6. Screenshot checklist (README / LinkedIn)

- [ ] Page 1 full view, 2025 + Residencial selected, footer visible
- [ ] Page 2 with one district selected (Eixample) and insight box
- [ ] Page 3 ranking table top 10 visible
- [ ] Model view showing the star schema
- [ ] One DAX measure open in the formula bar (weighted avg surface)
- [ ] Alt text / caption with source + lower-bound caveat

## Excel companion

`bi/barcelona-housing-bi.xlsx` contains KPI tables
(`district_yearly`, `neighbourhood_yearly`, `monthly_by_district`)
and the pivot-ready `fact_monthly` sheet. Insert → PivotTable,
filter `use_type_code = 1` for residential, rows = district,
values = sum of `transactions`; weighted avg surface in Excel is
`SUM(paired_surface_m2)/SUM(paired_transactions)` — never average
the averages.
