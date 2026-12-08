[![Livive](docs/assets/livive-banner.png)](https://www.livive.net/)

# cp-livive-net

Lightweight **Client Portal + Field Service Manager (FSM)** MVP for a carpet sales and installation business. Three roles — **Admin**, **Technician**, and **Customer** — share job messaging, quotes, and invoices around a single Job record.

**Live:** [https://cp.livive.net](https://cp.livive.net/)

[![cp-livive-net Demo](docs/assets/demos/latest/demo.gif)](https://cp.livive.net/)

## Quickstart

```sh
# Backend (http://localhost:3000)
cd server && npm install && npm start

# Frontend (http://localhost:5173, proxies /api -> :3000)
cd web && npm install && npm run dev
```

Or run the backend with Docker:

```sh
docker compose -f docker/compose.yaml up --build
```

## Documentation

- [Product Concept](concept.md) — product scope and MVP goals
- [Architecture & Conventions](docs/OVERVIEW.md) — architecture, conventions, CI build report, and demo accounts
- [Planning & API Contract](docs/PLANNING.md) — frozen API contract (§5), data model (§6), and decisions log (§9)
- [Backend](server/README.md) — Express + SQLite API
- [Frontend](web/README.md) — React + Vite + TypeScript SPA
- [Tests](tests/README.md) — pytest integration & security suite
- [CI Scripts](scripts/README.md) — Playwright screenshot & report tooling

-----

[![Mapped by AI-Atlas](https://getaiatlas.com/api/badge/jpeckenpaugh/cp-livive-net)](https://getaiatlas.com/projects/jpeckenpaugh/cp-livive-net)
