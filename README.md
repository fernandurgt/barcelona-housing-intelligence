# Barcelona Housing Intelligence Platform

A portfolio-grade, work-in-progress platform that turns housing data into secure APIs, analytical KPIs and decision-ready insights for Barcelona.

> **Status: v0.1 scaffold.** This repository is not deployed to production and does not claim real market coverage yet. The bundled dataset is **synthetic** and exists only to prove the pipeline end to end.

Built by **Fernando Silva** as a flagship project demonstrating Java/Spring Boot backend engineering, Python data/AI integration, PostgreSQL/SQL, BI thinking and a lightweight React interface.

## What it does

- Ingests housing records from CSV (synthetic sample today; official open-data sources next)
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

## Data sources and licence caveat

The bundled `data-pipeline/data/sample_properties.csv` is **synthetic sample data created for development**. It must not be presented as Barcelona market evidence.

Planned real sources are official open-data portals (for example Open Data BCN / Idescat / INE). Before ingesting any source, its licence, attribution requirements, update cadence and permitted use will be documented in this repository. Scraping sources whose terms prohibit it is out of scope.

## Security

- No secrets in Git; configuration comes from environment variables (see `.env.example`)
- Parameterized database access through JPA/repositories
- Input validation on API DTOs and pipeline records
- Actuator exposure limited to `health` and `info`
- Non-root containers where feasible
- See [SECURITY.md](SECURITY.md) and [docs/threat-model.md](docs/threat-model.md)

## Roadmap

- [x] v0.1 monorepo scaffold: API, pipeline, dashboard, CI, docs
- [ ] Ingest first official open-data source with licence documentation
- [ ] Persist pipeline output into PostgreSQL with ingestion-run tracking
- [ ] Authentication/authorization for write endpoints
- [ ] Advanced SQL analytics pack (window functions, percentiles, query plans)
- [ ] BI dashboard (Power BI/Tableau) with KPI screenshots and findings
- [ ] AI provider integration with evaluation, fallback, latency/cost notes
- [ ] Public demo deployment with seeded synthetic data

## Limitations

- Synthetic sample data only; no real market conclusions yet
- AI enrichment currently uses a deterministic local fallback, not a hosted LLM
- Write endpoints are not yet protected by user authentication
- No production deployment, SLA or real-user traffic is claimed

## Screenshots

Screenshots will be added only from the running application with clearly labelled synthetic/demo data.
