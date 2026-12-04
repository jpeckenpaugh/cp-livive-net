# cp.livive.net — API E2E test suite

Pytest + httpx suite that exercises the backend API end-to-end. It covers the
full MVP lifecycle (signup → job → messaging → quote → approve → assignment)
plus negative/RBAC cases (auth, validation, CSRF, role gating).

## How to run

```bash
cd /home/harry/cp-livive-net/server && npm install   # if not already installed
cd /home/harry/cp-livive-net
python3 -m venv .venv
.venv/bin/pip install -r tests/requirements.txt
.venv/bin/pytest -v tests
```

> On Debian, if `python3 -m venv` complains about `ensurepip`, install the
> system venv package first: `sudo apt-get install python3-venv`.

## How it works

- The suite spawns a fresh backend (`node server/src/index.js`) on a free port
  with a **temporary SQLite database** (`SEED_DEMO=0`), then tears it down after
  the run. Nothing is written to your real data and no containers are touched,
  so it is safe and repeatable.
- The `backend` fixture polls `GET /health` until the server is ready.
- Each test uses `httpx.Client` with cookies enabled and automatically sends
  `X-Requested-With: XMLHttpRequest` on non-GET requests (the backend's CSRF
  requirement).

## Using an already-running backend

Set `API_BASE_URL` to skip spawning a backend and point at one that is already
running:

```bash
API_BASE_URL=http://127.0.0.1:3000 .venv/bin/pytest -v tests
```

Note: `test_lifecycle.py` asserts the *first user becomes admin*, so it needs a
backend whose `users` table is empty (a fresh database). Point it at a seeded or
already-used backend only if you don't care about that assertion.

## Files

- `conftest.py` — `backend` fixture (spawns/tears down the server), HTTP client
  helper, and `signup`/`login`/`ensure_admin` helpers.
- `test_lifecycle.py` — one ordered test covering the full happy-path flow.
- `test_security.py` — negative and RBAC cases.
