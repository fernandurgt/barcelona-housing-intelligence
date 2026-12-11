# Load tests

k6 load tests for the market read API (`/api/market/districts`,
`/api/market/neighbourhoods`, `/actuator/health`).

## Run in CI (recommended first run)

GitHub → **Actions → Load test (manual) → Run workflow**. Choose a
scenario (`smoke`, `load`, `spike`) and virtual users. The workflow
starts PostgreSQL, builds and runs the backend jar, seeds a small
**synthetic-labelled** market fixture
(`fixtures/seed-market-synthetic.sql`, not official data), runs k6 and
uploads `load-test-summary.json` as an artifact.

The workflow disables the per-IP rate limiter
(`RATE_LIMIT_ENABLED=false`): it measures API capacity, not the limiter.
The limiter has its own unit tests.

## Run locally

With the backend running (Docker Compose or jar) and market data loaded:

```bash
BASE_URL=http://localhost:8080 SCENARIO=smoke k6 run load-tests/k6/market-api.js
BASE_URL=http://localhost:8080 SCENARIO=load VUS=50 k6 run load-tests/k6/market-api.js
BASE_URL=https://<service>.onrender.com SCENARIO=spike VUS=25 k6 run load-tests/k6/market-api.js
```

Remember the rate limiter (default 120 req/min/IP): from one IP it will
throttle the test by design. Raise `RATE_LIMIT_REQUESTS_PER_MINUTE` or
disable it for capacity runs, and say which you did when quoting numbers.

## How to read results

- `http_req_duration p(95)/p(99)` — latency budget: thresholds are
  p95 < 500 ms, p99 < 1000 ms on a small instance with cached monthly
  data. They are starting budgets, not measured guarantees.
- `http_req_failed` — must stay under 1%; a rise usually means pool
  exhaustion, thread saturation or the rate limiter.
- `checks` — correctness under load (status, JSON shape, Cache-Control).
- Compare runs only with the same scenario, VUs, data volume and cache
  state (cold vs warm cache changes everything for this API).

## Honest caveats

- **CI runner numbers are indicative, not production capacity.** Shared
  CPU, cold JVM/caches and a synthetic 840-row seed flatter some paths
  and penalise others.
- The public dashboard is served as a static snapshot from GitHub Pages
  (CDN), so API load is not the public-traffic bottleneck today.
- No load-test numbers are claimed in the README until a real run is
  recorded here with date, scenario, VUs and environment.

## Recorded runs

| Date | Environment | Scenario | VUs | p95 | Error rate | Notes |
|---|---|---|---|---|---|---|
| 2026-12-11 | GitHub Actions (CI runner, synthetic seed) | load | 25 | p95 1.44 ms, p99 2.76 ms | 0.00% (17,219 reqs, ~164 req/s) | Checks 100%; indicative only, not production capacity |
