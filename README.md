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
└── web/                # frontend SPA — React + Vite + TypeScript (WP2)
    └── README.md       # dev/build commands and structure
```

Deployment/infra lives in a **separate repo** at `~/app` (docker-compose, nginx config,
`build.sh`, `backup.sh`) — see its README. That repo is local-only (no remote).

## Key documentation (for future agents / contributors)

1. **`concept.md`** — the product concept and MVP scope.
2. **`docs/PLANNING.md`** — the **frozen API contract (§5)**, data model (§6), demo
   accounts (§7), and a decisions + delivery log (§9). **Read this before changing any
   API surface.**
3. **`server/README.md`** — backend run/build/env details.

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
