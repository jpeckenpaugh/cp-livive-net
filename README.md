<p align="center">
  <a href="https://www.livive.net/">
    <img src="docs/assets/livive-banner.png" alt="Livive — interactive portfolio of games, AI/ML, vision, language, and dev tools" width="100%">
  </a>
</p>

# cp-livive-net

Lightweight **Client Portal + Field Service Manager (FSM)** for a carpet sales and installation business. One Job record ties together shared and internal messaging, itemized quotes, and invoice tracking across admin, technician, and customer roles.

[![CI](https://github.com/jpeckenpaugh/cp-livive-net/actions/workflows/ci.yml/badge.svg)](https://github.com/jpeckenpaugh/cp-livive-net/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/demo-cp.livive.net-blue.svg)](https://cp.livive.net/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](#license)

**▶ [Try it in the browser](https://cp.livive.net/)** — sign in as each role and follow a job from shared messaging through quote approval and invoice tracking.

<p align="center">
  <a href="https://cp.livive.net/">
    <img src="docs/assets/demos/latest/demo.gif" alt="cp-livive-net demo: admin, technician, and customer job views with shared messaging, quotes, and invoices" width="100%">
  </a>
</p>
<p align="center"><sub>Job portal demo · <a href="https://cp.livive.net/">Open live app</a> · <a href="https://www.livive.net/p/cp-livive-net/">Livive project page</a></sub></p>

## What it is

- **Job-centric by design.** Every message, quote, and invoice hangs off one Job record with `pending → scheduled → in_progress → completed` status.
- **Three role-aware portals.** Admins create and assign work, technicians see only their assigned jobs, and customers see only their own projects and billing.
- **Tiered communication.** A shared thread keeps customer, installer, and owner aligned; internal notes stay hidden from the customer.
- **Quote-to-invoice lifecycle.** Itemized line items in integer cents, customer approve/reject, and invoice states from draft to paid.
- **Small, portable stack.** Express + SQLite API, React + Vite + TypeScript SPA, Docker deployment, and a pytest/Playwright CI pipeline with no external services.

## Quick start

Requires Node 22 (CI and Docker use 22) and Python 3.12 for the test suite.

```sh
# Backend API — http://localhost:3000
cd server
npm install
DB_PATH=./data/app.db npm start

# Frontend SPA — http://localhost:5173 (proxies /api → :3000)
cd web
npm install
npm run dev
```

Or run the backend in Docker:

```sh
docker compose -f docker/compose.yaml up --build
```

Run the end-to-end and security tests from the repo root:

```sh
python3.12 -m venv .venv
.venv/bin/pip install -r tests/requirements.txt
.venv/bin/pytest -v tests
```

Demo logins: `admin@cp.livive.net` / `admin123`, `tech1@cp.livive.net` / `tech123`, `client1@cp.livive.net` / `client123` — full list in [server/README.md](server/README.md#demo-accounts-seeded-on-first-boot).

## Documentation

| Doc | Contents |
| --- | --- |
| [Architecture & CI](docs/OVERVIEW.md) | service topology, API/CSRF conventions, CI build report, demo accounts |
| [Planning & API contract](docs/PLANNING.md) | MVP scope, frozen API contract, data model, and decisions log |
| [Product concept](concept.md) | roles, workflow pillars, and post-MVP extension horizons |
| [Backend API](server/README.md) | Express + SQLite routes, environment variables, Docker, and demo seed |
| [Frontend](web/README.md) | React/Vite structure, commands, money handling, and polling conventions |
| [Tests](tests/README.md) | pytest E2E lifecycle and security suite |
| [CI scripts](scripts/README.md) | Playwright screenshots and Markdown/HTML/PDF build report |

## Project layout

```
server/     Express + better-sqlite3 API (plain JS, no build step)
web/        React + Vite + TypeScript SPA
tests/      pytest end-to-end lifecycle and security suite
scripts/    Playwright screenshot and CI report tooling
docker/     backend container and compose file
config/     default backend configuration
docs/       architecture, planning, and visual assets
concept.md  product scope and MVP concept
```

## License

MIT License — see [LICENSE](LICENSE) for details.

-----

[![Mapped by AI-Atlas](https://getaiatlas.com/api/badge/jpeckenpaugh/cp-livive-net)](https://getaiatlas.com/projects/jpeckenpaugh/cp-livive-net)
