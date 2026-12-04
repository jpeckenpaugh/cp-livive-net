# cp.livive.net — MVP Planning & Decisions Log

**Status:** Greenlit for build — 2026-12-04
**Host:** GCP VM `harrys-carpet-staging-001` (us-east1-c), public IP `104.196.6.88`
**Domain:** `cp.livive.net` → this host (HTTPS via Let's Encrypt, live)

## 1. Product

Lightweight Client Portal + Field Service Manager (FSM) for a carpet sales/install business.
Three roles — **Admin** (owner), **Technician** (installer), **Customer** (client).
Job-centric: every message, quote, and invoice attaches to a Job. Each job has a shared
thread (all roles) plus internal notes (admin + technician only). See `concept.md`.

## 2. MVP scope

- Login (email + password) with role-based dashboards.
- Admin: create/assign jobs, view all threads, internal notes, create quotes & invoices.
- Technician: view assigned jobs, message the customer, internal notes.
- Customer: view own jobs/status, message, approve/reject quotes, view invoices (status-only).
- Demo accounts: 1 admin, 2 technicians, 3 customers (seeded).

## 3. Decisions (greenlit 2026-12-04)

| # | Topic | Decision |
|---|---|---|
| A1 | Backend | Node 22, Express, better-sqlite3 (SQLite), plain JS (ESM) |
| A2 | Frontend | React + Vite + TypeScript, React Router, plain CSS |
| A3 | Delivery | Single nginx: serve SPA from `~/app/www`, proxy `/api/` → backend |
| B1 | API | base path `/api` (nginx strips prefix); integer IDs; ISO-8601 UTC dates |
| B2 | Errors | `{ "error": { "code", "message" } }` + proper HTTP status |
| C1 | Auth | HttpOnly + Secure + SameSite=Lax cookie `sid`; server-side sessions; bcrypt |
| C2 | CSRF | `X-Requested-With: XMLHttpRequest` header required on non-GET |
| C3 | Login UX | email + password + one-click demo account buttons |
| D1 | Assignment | one technician per job |
| D2 | Job status | `pending\|scheduled\|in_progress\|completed` |
| D3 | Messages | single table, `visibility: shared\|internal` |
| D4 | Quotes | explicit approve/reject endpoints; line items |
| D5 | Invoices | status-only `draft\|sent\|paid`; optional link to quote |
| E1 | Seed | sample jobs/messages/quotes/invoices (demo not empty) |
| E2 | Payments | out of scope (status-only) |
| F1 | Backend exposure | internal-only; `/health` + Docker healthcheck |
| F2 | Persistence | SQLite `/data/app.db`; bind-mount `~/app/data` |
| F3 | Backup | nightly cron (WAL checkpoint → copy DB + certbot dir) |
| F4 | Images | tag by git SHA; no `:latest` |
| F5 | Deploy | local `build.sh`; no CI for MVP |
| G1 | Repos | source in `~/cp-livive-net`; infra in `~/app`; local-only commits |

## 4. Architecture

```
browser
  │ HTTPS cp.livive.net
  ▼
nginx (cp-livive-nginx, :80/:443)
  ├─ /          → SPA static (./www, Vite build)
  └─ /api/*     → proxy_pass http://backend:3000/   (prefix stripped)
                     │
                     ▼
                backend (cp-livive-api, :3000, internal only)
                     │
                     ▼
                SQLite  /data/app.db   ← bind-mount ~/app/data
```

## 5. Frozen API contract

Externally all routes live under `/api/...`; the backend itself sees `/...` (nginx strips `/api/`).

Auth:
- `POST /auth/signup` `{name,email,password}` → `201 {user:{id,role,name,email}}` + `Set-Cookie: sid=...` (role = `admin` if this is the very first user, else `customer`; `409 {error:{code:"email_taken",message}}` if email exists; password must be ≥ 6 chars)
- `POST /auth/login` `{email,password}` → `200 {user:{id,role,name,email}}` + `Set-Cookie: sid=...`; `401 {error:{code:"invalid_credentials",message}}`
- `POST /auth/logout` → `204`
- `GET /auth/me` → `200 {user:{...}}` | `401`

Users (admin only):
- `GET /users?role=technician|customer` → `{users:[{id,name,email,role}]}`
- `POST /users` (admin) `{name,email,password,role}` where `role ∈ {technician,customer}` → `201 {user:{id,role,name,email}}` (no session created; `400 {error:{code:"invalid_role",message}}` for `admin`/other roles)

Jobs:
- `GET /jobs` (role-scoped) → `{jobs:[{id,title,status,address,customer_id,customer_name,technician_id,technician_name,created_at}]}`
- `POST /jobs` (admin) `{title,description,address,customer_id,technician_id?,status?}` → `201 {job}`
- `GET /jobs/:id` → `{job, customer, technician, messages:[], quote?, invoice?}` (role-gated)
- `PATCH /jobs/:id` (admin) partial `{title?,description?,address?,status?,technician_id?}` → `200`

Messages:
- `GET /jobs/:id/messages` → `{messages:[{id,sender_id,sender_name,visibility,body,created_at}]}` (customer sees only `shared`)
- `POST /jobs/:id/messages` `{body, visibility:"shared"|"internal"}` → `201`

Quotes:
- `GET /jobs/:id/quote` → `{quote:{id,job_id,status,items:[{id,description,quantity,unit,unit_price}],created_at}}` (404 if none)
- `POST /jobs/:id/quotes` (admin) `{items:[{description,quantity,unit,unit_price}]}` → `201`
- `POST /quotes/:id/approve` (customer) → `200`
- `POST /quotes/:id/reject` (customer) → `200`

Invoices:
- `GET /jobs/:id/invoice` → `{invoice:{id,job_id,quote_id?,status,total_cents,items:[...]}}` (404 if none)
- `POST /jobs/:id/invoices` (admin) `{quote_id?, items:[...]}` → `201`
- `PATCH /invoices/:id` (admin) `{status:"draft"|"sent"|"paid"}` → `200`

Health:
- `GET /health` → `200 {status:"ok"}`

Enums: `role: admin|technician|customer`; `job.status: pending|scheduled|in_progress|completed`;
`message.visibility: shared|internal`; `quote.status: draft|sent|approved|rejected`;
`invoice.status: draft|sent|paid`.

Conventions: integer IDs, ISO-8601 UTC timestamps, error envelope `{error:{code,message}}`.

## 6. Data model (SQLite tables)

- `users(id, role, name, email UNIQUE, password_hash, created_at)`
- `sessions(id, token UNIQUE, user_id, expires_at, created_at)`
- `jobs(id, customer_id, technician_id NULL, title, description, address, status, created_at, updated_at)`
- `messages(id, job_id, sender_id, visibility, body, created_at)`
- `quotes(id, job_id, status, created_at)`
- `invoices(id, job_id, quote_id NULL, status, total_cents, created_at)`
- `line_items(id, quote_id NULL, invoice_id NULL, description, quantity, unit, unit_price)`

## 7. Demo accounts (deterministic)

| Role | Name | Email | Password |
|---|---|---|---|
| Admin | Admin Owner | admin@cp.livive.net | admin123 |
| Technician | Tech One | tech1@cp.livive.net | tech123 |
| Technician | Tech Two | tech2@cp.livive.net | tech123 |
| Customer | Client One | client1@cp.livive.net | client123 |
| Customer | Client Two | client2@cp.livive.net | client123 |
| Customer | Client Three | client3@cp.livive.net | client123 |

Seed also creates 3 jobs (one per customer) with shared + internal messages, quotes
(approved / pending / sent), and invoices (draft / sent / paid) so the demo is not empty.

## 8. Work packages

- **WP1 Backend** → `~/cp-livive-net/server` (Dockerfile + migrations + seed)
- **WP2 Frontend** → `~/cp-livive-net/web` (Vite + TS SPA)
- **WP3 Infra** → `~/app` (compose service, nginx proxy, build.sh, backup)

## 9. Delivery log (2026-12-04)

Deployed live at https://cp.livive.net — all three roles verified end-to-end.

Integration notes & deviations (resolved at integration):
- **Money units (cents):** backend stores `unit_price`/`total_cents` as integer cents.
  Frontend editor works in dollars and converts to/from cents at the API boundary.
- **Healthcheck:** uses `127.0.0.1` (not `localhost`) — the app binds IPv4 only, and
  busybox `wget` resolves `localhost` to `::1`.
- **build.sh:** clears `www/` in place (never `rm -rf` the dir) — nginx bind-mounts it.
- **Tooling:** upgraded Docker Compose plugin (v5.8.1) and buildx (v0.39.1) on the host.
- **Seed quote statuses:** `approved`/`sent`/`draft` (maps to §7's "approved/pending/sent";
  §5 enum has no `pending`).

Demo accounts (also one-click buttons on the login screen):
| Role | Email | Password |
|---|---|---|
| Admin | admin@cp.livive.net | admin123 |
| Technician | tech1@cp.livive.net, tech2@cp.livive.net | tech123 |
| Customer | client1@cp.livive.net, client2@cp.livive.net, client3@cp.livive.net | client123 |
