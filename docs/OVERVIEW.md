# Architecture, Conventions & CI

## Architecture

```
browser → nginx (:443) → /api/* → backend (:3000, Express) → SQLite (/data/app.db)
                       → /     → static SPA (web/dist)
```

Full diagram in [PLANNING.md](PLANNING.md) §4; API contract in §5.

Deployment/infra lives in a separate local-only repo at `~/app` (docker-compose, nginx config, `build.sh`, `backup.sh`). Container definitions for local/standalone use are in `docker/Dockerfile` and `docker/compose.yaml`.

## Conventions

- API base path is `/api` (nginx strips it; the backend mounts routes at root).
- **Money is stored as integer cents** (`unit_price`, `total_cents`). The UI edits in dollars and converts at the API boundary (`QuotePanel`/`InvoicePanel`/`LineItemsEditor`).
- Auth: HttpOnly `sid` cookie (server-side sessions); CSRF via `X-Requested-With: XMLHttpRequest` header on all non-GET requests.
- Dates are ISO-8601 UTC; IDs are integers.
- Frontend routes use the role enum values: `/admin`, `/technician`, `/customer` (plus `/…/jobs/:id`). Do not introduce `/tech`-style aliases.

## CI & build report

Every push to `main` (and every PR) runs `.github/workflows/ci.yml`: it runs the pytest suite, captures Playwright screenshots of the key views, and publishes a build report (Markdown + HTML + PDF) to GitHub Pages at:

```
https://lok.livive.net/cp-livive-net/latest/
```

A "Build report" link on the admin dashboard opens this URL (configurable at build time via `VITE_REPORT_URL`, see `web/.env.example`).

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@cp.livive.net` | `admin123` |
| Technician | `tech1@cp.livive.net`, `tech2@cp.livive.net` | `tech123` |
| Customer | `client1@cp.livive.net`, `client2@cp.livive.net`, `client3@cp.livive.net` | `client123` |
