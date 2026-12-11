# Barcelona Housing Intelligence Platform

A portfolio-grade, work-in-progress platform that turns housing data into secure APIs, analytical KPIs and decision-ready insights for Barcelona.

> **Status: v0.3, work in progress.** Market activity data comes from an **official Open Data BCN source (CC BY 4.0)**; the bundled listing sample remains **synthetic** and is labelled as such.

Built by **Fernando Silva** as a flagship project demonstrating Java/Spring Boot backend engineering, Python data/AI integration, PostgreSQL/SQL, BI thinking and a lightweight React interface.

## Live demo

**Dashboard:** <https://fernandurgt.github.io/barcelona-housing-intelligence/>
(activates once GitHub Pages is enabled with source *GitHub Actions* —
see [docs/deploy.md](docs/deploy.md))

The dashboard shows **real official data** (Open Data BCN residential
notarial transactions, 2024–2025) from a committed snapshot, and switches
to the live Spring Boot API when `VITE_API_BASE_URL` is configured. The
backend deploys to Render from the `render.yaml` Blueprint; step-by-step
instructions and free-tier caveats are in [docs/deploy.md](docs/deploy.md).

[![CI](https://github.com/fernandurgt/barcelona-housing-intelligence/actions/workflows/ci.yml/badge.svg)](https://github.com/fernandurgt/barcelona-housing-intelligence/actions/workflows/ci.yml)

## Screenshots

![Dashboard hero — 16,645 known residential transactions in 2025](docs/screenshots/dashboard-hero.png)

![District ranking with schematic tile map](docs/screenshots/dashboard-districts.png)

![Neighbourhood ranking](docs/screenshots/dashboard-neighbourhoods.png)

## What it does

- Ingests **official Open Data BCN notarial transactions + transmitted surface** (CC BY 4.0) via the CKAN API, joined on year/month/district/neighbourhood/use type
- Loads official records into PostgreSQL with idempotent upserts and ingestion-run provenance (source, licence, retrieval time, row counts)
- Serves district/neighbourhood market rankings from analytical SQL views (window functions)
- Ingests housing records from CSV (synthetic sample for the listing/AI demo)
- Cleans, validates and deduplicates records with an explicit data-quality report
- Computes KPIs such as median price and median price per m² by district
- Enriches listings through a provider-agnostic AI interface with a deterministic local fallback (no API key required)
- Exposes properties through a validated Spring Boot REST API backed by PostgreSQL
- Presents KPIs and listings in a lightweight React dashboard with loading, error and empty states

## Architecture

```mermaid
flowchart LR
    A[Open data / CSV sources] --> B[Python ingestion pipeline]
    B --> C[Clean + validate + dedupe]
    C --> D[Data-quality report]
    C --> E[AI enrichment provider]
    E --> F[(PostgreSQL)]
    F --> G[Spring Boot REST API]
    G --> H[React dashboard]
    F --> I[SQL views / BI KPIs]
```

## Stack

| Layer | Technology |
|---|---|
| Backend | Java 21, Spring Boot 3, Spring Data JPA, Flyway, Maven |
| Database | PostgreSQL 16, SQL migrations, analytical views |
| Data / AI | Python 3.12, standard-library-first pipeline, provider-agnostic AI enrichment |
| Frontend | React + Vite, plain CSS/SVG charts |
| Quality | JUnit/Mockito, Python unittest, GitHub Actions, secret scanning |
| Runtime | Docker Compose for local development |

## Quickstart

### 1. Python pipeline (no external services)

```bash
cd data-pipeline
PYTHONPATH=src python3 -m housing_pipeline.cli \
  --input data/sample_properties.csv \
  --out-dir out
python3 -m unittest discover -s tests -v
```

Outputs: `cleaned_properties.csv`, `enriched_properties.json`, `kpis.json`, `quality_report.json`.

### 1b. Official open data (Open Data BCN, CC BY 4.0)

```bash
cd data-pipeline
PYTHONPATH=src python3 -m housing_pipeline.cli open-data \
  --from-year 2024 --to-year 2025 --out-dir out
```

Outputs: `market_transactions_monthly.csv`, `market_kpis.json`,
`market_quality_report.json`, `ingestion_manifest.json`.

To load into PostgreSQL (start the stack once so Flyway applies V2, then):

```bash
pip install '.[postgres]'   # optional psycopg extra; core pipeline is stdlib-only
DATABASE_URL=postgresql://housing_app:change-me-local-only@localhost:5432/housing \
PYTHONPATH=src python3 -m housing_pipeline.cli open-data \
  --from-year 2024 --to-year 2025 --out-dir out --load-postgres
```

Market API (residential by default, `useTypeCode=1`):

- `GET /api/market/districts?year=2025`
- `GET /api/market/neighbourhoods?year=2025&districtCode=2&limit=20`

Counts exclude suppressed small cells (`..` in the source), so totals are
lower bounds. This dataset contains **no prices**. Full provenance and
caveats: [docs/data-sources.md](docs/data-sources.md).

### 2. Full stack with Docker

```bash
cp .env.example .env   # replace placeholder values locally; never commit .env
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend health: http://localhost:8080/actuator/health
- API: http://localhost:8080/api/properties

### 3. Backend only

Requires JDK 21, Maven and PostgreSQL.

```bash
cd backend
mvn test
mvn spring-boot:run
```

## KPI definitions

| KPI | Definition |
|---|---|
| Median price | Median `price_eur` of valid, deduplicated listings in scope |
| Median price/m² | Median of `price_eur / surface_m2` per listing, grouped by district |
| Listing count | Valid deduplicated listings after quality checks |
| Rejection rate | Rejected input rows ÷ total input rows |
| Completeness | Non-empty required fields ÷ total required field values |

Full definitions, grain and caveats: [docs/kpi-dictionary.md](docs/kpi-dictionary.md).

## Data sources and licence

Official market data: **Ajuntament de Barcelona, Open Data BCN, CC BY 4.0**
— notarial property transactions and transmitted surface by use type,
retrieved through the CKAN API. Only geolocated transactions are published
and small counts are suppressed, so totals are lower bounds; there is no
price data in this source. See [docs/data-sources.md](docs/data-sources.md)
for attribution, grain, retrieval method and limitations.

The bundled `data-pipeline/data/sample_properties.csv` is **synthetic sample data created for development**. It must not be presented as Barcelona market evidence. Scraping sources whose terms prohibit it is out of scope.

## Security

- No secrets in Git; configuration comes from environment variables (see `.env.example`)
- Parameterized database access through JPA/repositories
- Input validation on API DTOs and pipeline records
- Actuator exposure limited to `health` and `info`
- Non-root containers where feasible
- See [SECURITY.md](SECURITY.md) and [docs/threat-model.md](docs/threat-model.md)

## Scalability

Stateless modular monolith, indexed PostgreSQL, idempotent ingestion,
and a read path decoupled from writes: the public dashboard is a static
official-data snapshot on GitHub Pages (CDN), while the API serves
monthly market data behind HTTP `Cache-Control` + Caffeine caching, a
per-IP rate limiter and a bounded HikariCP pool. k6 load tests live in
[`load-tests/`](load-tests/README.md) with a manual CI workflow;
recorded capacity numbers are pending the first run and CI figures will
be labelled indicative, not production capacity. Design, bottlenecks
and trigger-based roadmap: [docs/scalability.md](docs/scalability.md).

## Roadmap

- [x] v0.1 monorepo scaffold: API, pipeline, dashboard, CI, docs
- [x] Ingest first official open-data source with licence documentation (Open Data BCN, CC BY 4.0)
- [x] Persist pipeline output into PostgreSQL with ingestion-run tracking
- [ ] Authentication/authorization for write endpoints
- [ ] Advanced SQL analytics pack (window functions, percentiles, query plans)
- [ ] BI dashboard (Power BI/Tableau) with KPI screenshots and findings
- [ ] AI provider integration with evaluation, fallback, latency/cost notes
- [x] Public demo deployment (GitHub Pages dashboard with official-data snapshot; Render Blueprint for API + PostgreSQL)

## Limitations

- Official data covers transaction counts/surface only (no prices); listing/price demo data is still synthetic
- Official totals are lower bounds (geolocated transactions only, suppressed small counts)
- AI enrichment currently uses a deterministic local fallback, not a hosted LLM
- Write endpoints are not yet protected by user authentication
- No production deployment, SLA or real-user traffic is claimed

## Screenshots

Screenshots will be added only from the running application; the public dashboard shows official Open Data BCN data with source and licence attribution.
