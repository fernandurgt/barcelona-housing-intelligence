# Architecture

## Decision: modular monolith first

The backend starts as a Spring Boot modular monolith. Microservices, Kafka and Kubernetes are deliberately out of scope until there is measured load or team pressure that justifies them.

## Modules

- `property`: property entity, repository, service, controller and DTOs
- `market`: official Open Data BCN market views, JdbcTemplate repository, service, controller and DTOs
- `common`: API errors and global exception handling
- `config`: security and application configuration

## Data flow

1. Python pipeline ingests CSV/open-data records.
2. Records are cleaned, validated, deduplicated and quality-checked.
3. AI enrichment adds a summary, segment and tags through a provider interface.
4. Official market records are upserted into PostgreSQL by the Python loader (optional psycopg extra), with ingestion-run provenance.
5. Spring Boot exposes read/write APIs; SQL views support BI KPIs.
6. React consumes the API and renders KPI cards, district chart and listings.

## Database

Flyway `V1` creates districts, neighbourhoods, properties, ingestion runs and data-quality checks. `V2` adds `market_transactions_monthly` (monthly grain, suppression flags, generated average surface), provenance columns on `ingestion_runs`, and the `market_district_yearly` / `market_neighbourhood_yearly_ranked` analytical views.

## Trade-offs

- Standard-library-first Python keeps the pipeline reproducible without heavy dependencies.
- A deterministic local AI fallback allows development and tests without API keys or cost.
- Docker Compose is for local development, not a production deployment claim.
