# cp.livive.net — Backend API (WP1)

Lightweight Client Portal + Field Service Manager backend.

**Stack:** Node.js (plain JavaScript, ESM), Express, better-sqlite3 (SQLite).
No TypeScript, no build step — run directly with `node src/index.js`.

## Run locally

```bash
npm install
node src/index.js
# or: npm start
```

Listens on `0.0.0.0:${PORT:-3000}`. The SQLite schema is created automatically on
boot (`CREATE TABLE IF NOT EXISTS`). Demo data is seeded on first boot (idempotent).

> Local note: the default `DB_PATH` is `/data/app.db` (for the container). For local
> development set `DB_PATH` to a writable path, e.g. `DB_PATH=./data/app.db`.

## Environment variables

| Var             | Default        | Description                                                        |
| --------------- | -------------- | ------------------------------------------------------------------ |
| `PORT`          | `3000`         | HTTP listen port                                                    |
| `DB_PATH`       | `/data/app.db` | SQLite file path (parent directory is created if missing)           |
| `SEED_DEMO`     | `1` (on)       | Seed demo data on boot if the `users` table is empty. Set `0` to disable |
| `SESSION_SECRET`| *(unused)*     | Reserved for future use. Sessions use opaque random tokens stored server-side, so no signing key is required. |

## Demo accounts (seeded on first boot)

| Role       | Name         | Email                    | Password  |
| ---------- | ------------ | ------------------------ | --------- |
| Admin      | Admin Owner  | admin@cp.livive.net      | admin123  |
| Technician | Tech One     | tech1@cp.livive.net      | tech123   |
| Technician | Tech Two     | tech2@cp.livive.net      | tech123   |
| Customer   | Client One   | client1@cp.livive.net    | client123 |
| Customer   | Client Two   | client2@cp.livive.net    | client123 |
| Customer   | Client Three | client3@cp.livive.net    | client123 |

Seed also creates 3 jobs (one per customer) with shared + internal messages, quotes
(`approved` / `sent` / `draft`), and invoices (`draft` / `sent` / `paid`) with line items.

## Docker

```bash
docker build -t cp-livive-api .
docker run --rm -p 3000:3000 -v "$(pwd)/data:/data" cp-livive-api
```

The image uses `node:22-alpine`, installs production deps only (`npm ci --omit=dev`),
and runs `node src/index.js`.

## Frontend / Infra integration notes

- **Base path:** routes are mounted at root (`/health`, `/auth/login`, …). nginx is
  expected to strip the `/api/` prefix when proxying `cp.livive.net/api/*`.
- **Session cookie:** `sid` — `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, 7-day expiry.
- **CSRF:** every authenticated non-GET request must send the header
  `X-Requested-With: XMLHttpRequest`, otherwise it is rejected with `403`.
- **Health check:** `GET /health` → `200 {"status":"ok"}` (use for Docker healthcheck).
- **Errors:** every error uses the envelope `{"error":{"code","message"}}`.
- **IDs / dates:** integer IDs; ISO-8601 UTC timestamps (e.g. `2026-12-04T12:00:00.000Z`).

## API endpoints

### Auth
- `POST /auth/signup` `{name,email,password}` → `201 {user:{id,role,name,email}}` + `Set-Cookie` (first user becomes `admin`, later ones `customer`)
- `POST /auth/login` `{email,password}` → `200 {user:{id,role,name,email}}` + `Set-Cookie`
- `POST /auth/logout` → `204`
- `GET /auth/me` → `200 {user:{...}}`

### Users (admin)
- `GET /users?role=technician|customer` → `{users:[{id,name,email,role}]}`
- `POST /users` (admin) `{name,email,password,role}` (`role ∈ technician|customer`) → `201 {user}`

### Jobs
- `GET /jobs` (role-scoped) → `{jobs:[...]}`
- `POST /jobs` (admin) `{title,description,address,customer_id,technician_id?,status?}` → `201`
- `GET /jobs/:id` → `{job, customer, technician, messages, quote?, invoice?}`
- `PATCH /jobs/:id` (admin) → `200`

### Messages
- `GET /jobs/:id/messages` → `{messages:[...]}` (customer sees only `shared`)
- `POST /jobs/:id/messages` `{body, visibility:"shared"|"internal"}` → `201`

### Quotes
- `GET /jobs/:id/quote` → `{quote}` (404 if none)
- `POST /jobs/:id/quotes` (admin) `{items:[{description,quantity,unit,unit_price}]}` → `201`
- `POST /quotes/:id/approve` (customer) → `200`
- `POST /quotes/:id/reject` (customer) → `200`

### Invoices
- `GET /jobs/:id/invoice` → `{invoice}` (404 if none)
- `POST /jobs/:id/invoices` (admin) `{quote_id?, items:[...]}` → `201`
- `PATCH /invoices/:id` (admin) `{status:"draft"|"sent"|"paid"}` → `200`

### Health
- `GET /health` → `200 {status:"ok"}`

Enums: `role: admin|technician|customer`; `job.status: pending|scheduled|in_progress|completed`;
`message.visibility: shared|internal`; `quote.status: draft|sent|approved|rejected`;
`invoice.status: draft|sent|paid`.
