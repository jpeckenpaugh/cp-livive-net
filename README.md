# cp-livive-net

Lightweight **Client Portal + Field Service Manager (FSM)** MVP for a carpet
sales/installation business. Three roles — **Admin** (owner), **Technician**
(installer), and **Customer** (client) — share job messaging, quotes, and invoices
around a single Job record.

**Live:** https://cp.livive.net

## Repo layout

```
cp-livive-net/
├── concept.md          # product spec — read this first
├── docs/
│   └── PLANNING.md     # frozen API contract, decisions log, delivery log (source of truth)
├── server/             # backend API — Express + better-sqlite3 (WP1)
│   └── README.md       # env vars, endpoints, how to run
├── web/                # frontend SPA — React + Vite + TypeScript (WP2)
│   └── README.md       # dev/build commands and structure
├── scripts/            # CI build-report tooling (screenshots + report)
│   └── README.md       # harness/report usage + Pages URL
└── .github/workflows/  # CI & build-report pipeline
    └── ci.yml
```

Deployment/infra lives in a **separate repo** at `~/app` (docker-compose, nginx config,
`build.sh`, `backup.sh`) — see its README. That repo is local-only (no remote).

## Key documentation (for future agents / contributors)

1. **`concept.md`** — the product concept and MVP scope.
2. **`docs/PLANNING.md`** — the **frozen API contract (§5)**, data model (§6), demo
   accounts (§7), and a decisions + delivery log (§9). **Read this before changing any
   API surface.**
3. **`server/README.md`** — backend run/build/env details.

## CI & build report

Every push to `main` (and every PR) runs `.github/workflows/ci.yml`: it runs the
pytest suite, captures Playwright screenshots of the key views, and publishes a
build report (Markdown + HTML + PDF) to GitHub Pages at:

```
https://lok.livive.net/cp-livive-net/latest/
```

A "Build report" link on the admin dashboard opens this URL. The URL is configurable
at build time via `VITE_REPORT_URL` (see `web/.env.example`).

> **One-time setup (repo owner):** the workflow commits to the `gh-pages` branch,
> but GitHub Pages itself must be enabled once in repo **Settings → Pages →
> Source = "Deploy from a branch" → branch `gh-pages` / `(root)`**. See
> `scripts/README.md` for details.

## Quickstart (local dev)

Backend:

```sh
cd server && npm install && npm start          # http://localhost:3000
```

Frontend (dev server proxies `/api` → `http://localhost:3000`):

```sh
cd web && npm install && npm run dev           # http://localhost:5173
```

Production build:

```sh
cd web && npm run build                        # emits dist/
```

## Deploy

The app runs containerized behind nginx on the GCP host. Deploy with:

```sh
cd ~/app && ./build.sh
```

See `~/app/README.md` for the full deploy / backup / rollback guide.

## Architecture (summary)

```
browser → nginx (:443) → /api/* → backend (:3000, Express) → SQLite (/data/app.db)
                       → /     → static SPA (web/dist)
```

Full diagram in `docs/PLANNING.md` §4; API contract in §5.

## Conventions (important)

- API base path is `/api` (nginx strips it; the backend mounts routes at root).
- **Money is stored as integer cents** (`unit_price`, `total_cents`). The UI edits in
  dollars and converts at the API boundary (`QuotePanel`/`InvoicePanel`/`LineItemsEditor`).
- Auth: HttpOnly `sid` cookie (server-side sessions); CSRF via `X-Requested-With:
  XMLHttpRequest` header on all non-GET requests.
- Dates are ISO-8601 UTC; IDs are integers.
- Frontend routes use the role enum values: `/admin`, `/technician`, `/customer`
  (plus `/…/jobs/:id`). Do not introduce `/tech`-style aliases.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@cp.livive.net | admin123 |
| Technician | tech1@cp.livive.net, tech2@cp.livive.net | tech123 |
| Customer | client1@cp.livive.net, client2@cp.livive.net, client3@cp.livive.net | client123 |
