// Load test for the market read API.
//
// Usage:
//   BASE_URL=http://localhost:8080 k6 run load-tests/k6/market-api.js
//   BASE_URL=https://<service>.onrender.com SCENARIO=load VUS=50 \
//     k6 run load-tests/k6/market-api.js
//
// Scenarios:
//   smoke  1 VU, 30s            - sanity: endpoints answer correctly
//   load   ramp to VUS, hold    - sustained read traffic (default)
//   spike  sudden jump to VUS*3 - burst behaviour / graceful degradation
//
// Note: the API rate limiter (default 120 req/min/IP) will throttle a
// load test from a single IP by design. For capacity measurement run the
// backend with RATE_LIMIT_ENABLED=false (the CI workflow does this), or
// raise RATE_LIMIT_REQUESTS_PER_MINUTE. Measuring the limiter itself is a
// separate, deliberate test.

import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = (__ENV.BASE_URL || "http://localhost:8080").replace(/\/$/, "");
const SCENARIO = __ENV.SCENARIO || "load";
const VUS = parseInt(__ENV.VUS || "25", 10);
const YEAR = __ENV.YEAR || "2025";

const scenarios = {
  smoke: {
    executor: "constant-vus",
    vus: 1,
    duration: "30s",
  },
  load: {
    executor: "ramping-vus",
    startVUs: 0,
    stages: [
      { duration: "30s", target: VUS },
      { duration: "1m", target: VUS },
      { duration: "15s", target: 0 },
    ],
    gracefulRampDown: "10s",
  },
  spike: {
    executor: "ramping-vus",
    startVUs: 0,
    stages: [
      { duration: "10s", target: 5 },
      { duration: "10s", target: VUS * 3 },
      { duration: "30s", target: VUS * 3 },
      { duration: "15s", target: 0 },
    ],
    gracefulRampDown: "10s",
  },
};

export const options = {
  scenarios: { [SCENARIO]: scenarios[SCENARIO] || scenarios.load },
  thresholds: {
    // Indicative budgets for a small instance + cached monthly data.
    // Tighten once a production baseline exists; do not quote CI-runner
    // numbers as production capacity.
    http_req_duration: ["p(95)<500", "p(99)<1000"],
    http_req_failed: ["rate<0.01"],
    checks: ["rate>0.99"],
  },
};

const DISTRICTS = [null, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function () {
  const district = DISTRICTS[Math.floor(Math.random() * DISTRICTS.length)];

  const districtsRes = http.get(
    `${BASE_URL}/api/market/districts?year=${YEAR}`,
    { tags: { endpoint: "districts" } },
  );
  check(districtsRes, {
    "districts 200": (r) => r.status === 200,
    "districts is array": (r) => {
      try {
        return Array.isArray(r.json());
      } catch (e) {
        return false;
      }
    },
    "districts cache-control": (r) =>
      (r.headers["Cache-Control"] || "").includes("max-age"),
  });

  const neighbourhoodUrl =
    `${BASE_URL}/api/market/neighbourhoods?year=${YEAR}&limit=20` +
    (district ? `&districtCode=${district}` : "");
  const neighbourhoodsRes = http.get(neighbourhoodUrl, {
    tags: { endpoint: "neighbourhoods" },
  });
  check(neighbourhoodsRes, {
    "neighbourhoods 200": (r) => r.status === 200,
  });

  if (__ITER % 10 === 0) {
    const healthRes = http.get(`${BASE_URL}/actuator/health`, {
      tags: { endpoint: "health" },
    });
    check(healthRes, { "health 200": (r) => r.status === 200 });
  }

  sleep(Math.random() * 0.5);
}
