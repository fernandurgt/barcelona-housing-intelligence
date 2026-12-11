# Deployment

Two independent pieces:

| Piece | Host | Cost | Data shown |
|---|---|---|---|
| React dashboard | GitHub Pages | Free | Committed official-data snapshot, or live API when configured |
| Spring Boot API + PostgreSQL | Render (Blueprint) | Free tiers | Live official data after the pipeline load |

Live demo (activates after GitHub Pages is enabled, see below):
<https://fernandurgt.github.io/barcelona-housing-intelligence/>

## 1. Frontend on GitHub Pages

The workflow `.github/workflows/pages.yml` builds the frontend with
`VITE_BASE_PATH=/barcelona-housing-intelligence/` (project-site base path)
and deploys `frontend/dist` with `actions/deploy-pages`.

One-time setup by the repository owner:

1. Open the repository on GitHub → **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Push to `main` (or run the workflow manually from the **Actions** tab:
   *Deploy frontend to GitHub Pages → Run workflow*).
4. Open <https://fernandurgt.github.io/barcelona-housing-intelligence/>.

No backend is required for the demo: the dashboard renders the committed
snapshot in `frontend/src/data/marketSnapshot.json`, generated from the
official Open Data BCN pipeline (CC BY 4.0) and labelled with source,
licence and retrieval date in the UI.

### Refresh the snapshot

```bash
cd data-pipeline
PYTHONPATH=src python3 -m housing_pipeline.cli open-data \
  --from-year 2024 --to-year 2025 --out-dir out
cd ..
python3 scripts/generate-frontend-snapshot.py --pipeline-out data-pipeline/out
```

Commit the updated `frontend/src/data/marketSnapshot.json`; the Pages
workflow redeploys automatically.

## 2. Backend + PostgreSQL on Render

`render.yaml` is a Render Blueprint: one free Docker web service built
from `backend/Dockerfile` plus one free PostgreSQL database, both in
Frankfurt. Flyway migrations run on startup. The app binds Render's
injected `PORT`, health checks hit `/actuator/health`, and database
credentials are injected by Render (`fromDatabase`) — no secrets in Git.
CORS allows the GitHub Pages origin via `CORS_ALLOWED_ORIGINS`.

Steps for the account owner:

1. Create a free account at <https://render.com> (sign in with GitHub).
2. **New → Blueprint**, connect the
   `fernandurgt/barcelona-housing-intelligence` repository and select
   `render.yaml`. Review the two free resources and apply.
3. Wait for the first deploy, then verify:
   - `https://barcelona-housing-api.onrender.com/actuator/health`
     (exact hostname is shown in the Render dashboard)
   - `https://barcelona-housing-api.onrender.com/api/market/districts?year=2025`
     (empty list until step 4 loads data)
4. Load the official data into the Render database. In the Render
   dashboard open the database and copy its **External Database URL**,
   then run locally (never commit the URL):

   ```bash
   cd data-pipeline
   pip install '.[postgres]'
   DATABASE_URL='<external-database-url-from-render>' \
   PYTHONPATH=src python3 -m housing_pipeline.cli open-data \
     --from-year 2024 --to-year 2025 --out-dir out --load-postgres
   ```

   The loader is idempotent, so re-running it is safe.
5. Point the Pages dashboard at the live API: repository
   **Settings → Secrets and variables → Actions → Variables**, add
   `VITE_API_BASE_URL` = `https://barcelona-housing-api.onrender.com/api`
   (use the real hostname), then re-run the Pages workflow. If the API is
   unreachable, the dashboard falls back to the snapshot and says so.

### Free-tier caveats (check current Render terms)

- Free web services spin down when idle; the first request after idle
  takes longer (cold start).
- Free PostgreSQL databases have size limits and may expire after a
  limited period on the free plan — treat this as a demo database and
  re-run the loader after recreating it. The committed snapshot keeps
  the public demo working regardless.

## Local equivalents

```bash
cp .env.example .env   # placeholder values only; never commit .env
docker compose up --build
```

Frontend build with the Pages base path, exactly as CI does:

```bash
cd frontend
npm ci
VITE_BASE_PATH=/barcelona-housing-intelligence/ npm run build
```
