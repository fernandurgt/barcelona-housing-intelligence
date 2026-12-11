# Data Sources

## Official source in use: Open Data BCN notarial transactions

| Item | Detail |
|---|---|
| Publisher | Ajuntament de Barcelona — Open Data BCN |
| Licence | **CC BY 4.0** (Creative Commons Attribution 4.0) |
| Attribution | Data: Ajuntament de Barcelona, Open Data BCN, CC BY 4.0 |
| Portal | https://opendata-ajuntament.barcelona.cat |
| Retrieval | CKAN API `package_show` (resource discovery by year) + `datastore_search` (paginated, limit/offset). Direct CSV download is not used. |
| First retrieved | 2026-12-11 (2024 and 2025 resources) |
| Reproducibility | Every run writes `ingestion_manifest.json` with datasets, resource IDs/names, row counts, licence and `retrieved_at`; the PostgreSQL loader stores the same provenance in `ingestion_runs`. |

### Datasets

1. `notaris_compravendes_trans_tip_us` — number of real-estate property
   transactions based on notarial records, by property use type.
   Value field: `Nombre` (text).
2. `notaris_compravendes_trans_tip_us_sup` — transmitted surface in m² for
   the same transactions. Value field: `Superficie_m2` (text).

Both publish one resource per year (2012–2026 at first retrieval) with
identical grain:

`year × month × district (code/name) × neighbourhood (code/name) × use type (code/name)`

Use types include Residencial (code 1), Aparcament, Comercial, Oficina,
Industrial, Equipaments, Solars, Turístic and No consta. Barcelona has
10 districts and 73 neighbourhoods; both were fully covered in 2024–2025.

### Caveats that shape every KPI

- **Geolocated transactions only.** The publisher includes only
  transactions it could geolocate, so counts are not a complete census of
  Barcelona sales.
- **Suppression.** Small counts are published as `..`. This project stores
  them as `NULL` with an explicit `*_suppressed` flag — never as zero.
  Any total over known cells is therefore a **lower bound**, and the
  number of suppressed cells is always reported alongside it. In the
  2024–2025 pull, 2,608 of 5,469 transaction cells were suppressed
  (mostly small non-residential use types); residential suppression was
  comparatively low.
- **No prices.** This dataset has transaction counts and surface only.
  It must never be presented as price or price/m² evidence. Price KPIs in
  this repository still come from the clearly labelled synthetic sample
  until a licensed price source is added.
- **Average surface is a mean, not a typical dwelling size.** It is
  computed only over paired cells (both count and surface known) and is
  sensitive to large-surface transactions (for example whole-building or
  non-residential transmissions recorded under a use type). District
  averages moved noticeably year to year in some districts; treat them as
  composition-sensitive indicators, not medians.
- **Revisions.** The publisher may restate historical resources. The
  loader upserts on the monthly grain, so re-running a year refreshes
  values in place and records a new ingestion run.

### How to reproduce

```bash
cd data-pipeline
# Fetch + transform + KPI/quality/manifest outputs (stdlib only)
PYTHONPATH=src python3 -m housing_pipeline.cli open-data \
  --from-year 2024 --to-year 2025 --out-dir out

# Optional: load into PostgreSQL (Flyway V2 schema must be applied first,
# e.g. by starting the backend once). Requires the psycopg extra.
pip install '.[postgres]'
DATABASE_URL=postgresql://housing_app:change-me-local-only@localhost:5432/housing \
PYTHONPATH=src python3 -m housing_pipeline.cli open-data \
  --from-year 2024 --to-year 2025 --out-dir out --load-postgres
```

Generated outputs (`out/`) are gitignored and are not committed.

## Synthetic sample (development only)

`data-pipeline/data/sample_properties.csv` is synthetic data created for
development and tests. It is not Barcelona market evidence and is labelled
as synthetic wherever it appears.
