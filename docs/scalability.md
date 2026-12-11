# Scalability

How this platform scales, what would break first, and what was
deliberately **not** built. The goal is defensible engineering for the
actual workload — official monthly housing data for one city — not
technology collection.

## Current shape

- **Stateless modular monolith** (Java 21 / Spring Boot). No server-side
  sessions, so instances can be added behind a load balancer without
  redesign.
- **PostgreSQL** with indexes on the real query patterns, Flyway
  migrations, analytical views with window functions, and a bounded
  HikariCP pool (env-tunable). Ingestion is idempotent
  (`ON CONFLICT` upsert, one transaction, provenance in
  `ingestion_runs`), so re-running a pipeline never duplicates data.
- **Read path is decoupled from write path.** The public dashboard is a
  static snapshot of official data served from GitHub Pages (CDN). The
  API serves the same monthly data behind two cache layers (below).
- **Bounded responses everywhere:** pagination/limit validation on list
  endpoints, gzip compression, configurable Tomcat threads.

## Added in the scalability pack

| Control | Why | Knob |
|---|---|---|
| Caffeine cache on market endpoints (TTL 1 h) | Source data changes monthly; repeated reads should not hit PostgreSQL | `MARKET_CACHE_TTL_SECONDS`, `MARKET_CACHE_MAX_SIZE` |
| `Cache-Control: public, max-age=3600` | Browsers/CDNs absorb traffic before it reaches the API — the cheapest scaling lever | same TTL |
| Per-IP token-bucket rate limit (120 req/min, 429 + `Retry-After`) | One abusive client cannot exhaust threads/pool; health checks exempt | `RATE_LIMIT_ENABLED`, `RATE_LIMIT_REQUESTS_PER_MINUTE` |
| HikariCP pool config | Pool size follows instance size, not traffic spikes; timeouts fail fast instead of queueing forever | `DB_POOL_*` |
| Gzip + Tomcat thread config | Smaller payloads, explicit concurrency budget | `TOMCAT_THREADS_MAX` |
| Actuator `health,info` only | `metrics`/`env`/`beans` leak internals; they stay unexposed until authenticated scraping exists | — |
| k6 load tests + manual CI workflow | Capacity claims need measurements, not adjectives | `load-tests/` |

Deliberate trade-offs:

- **In-process cache and rate limiter.** Correct for one instance and
  read-only, slowly changing data. With N instances, caches are per
  instance (acceptable: TTL-bounded staleness) and rate limits multiply
  by N (acceptable until abuse is real). Redis/shared state is a
  measured-need upgrade, not a default.
- **`X-Forwarded-For` not trusted by default.** Only enable
  `RATE_LIMIT_TRUST_FORWARDED_FOR` behind a proxy that sets it;
  otherwise clients can spoof their rate-limit bucket.

## Bottlenecks, in the order they would bite

1. **Database connections / slow analytical queries** — first under real
   API traffic. Mitigations already in: indexes, cache, pool bounds.
   Next: materialized views refreshed on ingestion, `EXPLAIN ANALYZE`
   on the market views, then read replicas.
2. **Single instance CPU/memory** (free-tier hosting). Next: vertical
   size, then horizontal replicas — the app is stateless, but the
   in-process cache/limiter trade-offs above apply.
3. **Ingestion volume/frequency.** Monthly batch today. If sources
   became hourly/streaming: scheduled orchestration with retries and
   alerting first; a queue (and only then something like Kafka) when
   producers/consumers genuinely decouple.
4. **Table growth.** 5,469 rows today (2024–2025). At millions of rows:
   partition `market_transactions_monthly` by year, archive cold years,
   keep the grain PK as the partition-friendly key it already is.
5. **Write endpoints.** Currently minimal and unauthenticated writes are
   a known limitation (see README); auth + per-user limits come before
   any public write traffic.

## Scaling roadmap (trigger-based, not calendar-based)

| Trigger | Move |
|---|---|
| p95 latency rises / DB CPU saturated | Materialized views + query-plan tuning |
| API traffic exceeds one instance | Horizontal replicas + CDN cache in front; shared rate limiting at gateway |
| Read load ≫ write load | PostgreSQL read replica for market endpoints |
| Ingestion becomes frequent/multi-source | Scheduler + retry/alerting; queue only with real decoupling |
| Rows in the millions | Yearly partitioning, cold-data archival |
| Team/product growth | Split modules into services only where ownership/scaling actually diverges |

Explicitly **not** planned without a trigger: microservices, Kafka,
Kubernetes, Redis, sharding. Each adds operating cost this workload
does not yet justify.

## Capacity assumptions

- Public dashboard traffic: absorbed by GitHub Pages CDN (static
  snapshot); API is not in that path.
- API traffic today: demo/recruiter scale. No production SLA or
  real-user load is claimed.
- Load-test numbers: **pending first CI run** (manual workflow in
  `.github/workflows/load-test.yml`). CI-runner results will be
  recorded in `load-tests/README.md` as indicative, with environment
  and scenario, never as production capacity.

## Interview talking points

**60-second defence**

> “It's a stateless modular monolith with indexed PostgreSQL and
> idempotent ingestion. The data changes monthly, so the public read
> path is a static snapshot on a CDN, and the API sits behind HTTP and
> in-process caching with a per-IP rate limiter and a bounded
> connection pool. If traffic grew, I'd measure first: materialized
> views and query plans, then horizontal replicas, then a read
> replica. I didn't use Kafka or microservices because the problem
> doesn't ask for them — scaling is answering the measured bottleneck,
> not collecting technology.”

**Hard questions, honest answers**

- *“What breaks first?”* — DB connections/analytical queries; that's
  why cache, indexes and pool bounds came before anything exotic.
- *“Why not Redis?”* — One instance, monthly data, TTL-bounded
  staleness is fine. Redis earns its place with multiple instances or
  shared rate limiting.
- *“Why not microservices?”* — One bounded context, one team of one.
  Modules keep the seams; splitting now would buy network failure modes
  for free.
- *“How do you know it scales?”* — I don't claim production numbers.
  There's a k6 suite with thresholds and a manual CI workflow; first
  recorded run is pending, and CI numbers are indicative only.
- *“What about write scaling?”* — Writes are batch ingestion,
  idempotent and transactional. Public write endpoints need auth and
  per-user limits before traffic, in that order.
