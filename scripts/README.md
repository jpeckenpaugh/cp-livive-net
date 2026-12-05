# scripts/ — CI build-report tooling

These scripts produce the screenshots + build report that the CI workflow
(`.github/workflows/ci.yml`) publishes to GitHub Pages under `/latest/`.

## Files

- `screenshots.py` — Playwright (Chromium) harness. Logs in as the demo accounts
  (see `docs/PLANNING.md` §7) and captures the key views into
  `artifacts/screenshots/*.png`. Also writes plain-text DOM snapshots to
  `artifacts/text/*.txt`. Reads `APP_URL` (default `http://127.0.0.1:4173`).
- `report.py` — reads `artifacts/junit.xml` (pytest `--junitxml`), the screenshots,
  the text snapshots, and `GITHUB_*` build env vars, then writes
  `artifacts/report.md`, `artifacts/index.html`, and `artifacts/report.pdf`.
  The text snapshots are included in `report.md` only; HTML/PDF use screenshots.
- `requirements.txt` — Python deps for these scripts (`playwright`, `markdown`).

## Stable report URL

The workflow publishes `artifacts/` to the `gh-pages` branch under `latest/`, so
the report is always available at:

```
https://lok.livive.net/cp-livive-net/latest/
```

## One-time manual setup (repo owner)

GitHub Pages is NOT enabled automatically by the workflow. The repo owner must do
this **once**:

1. Open the repo → **Settings** → **Pages**.
2. Under **Build and deployment** → **Source**, choose **"Deploy from a branch"**.
3. Set **Branch** to `gh-pages` and the folder to **`/ (root)`**.
4. **Save**.

The workflow then pushes to `gh-pages` and Pages serves it. (The workflow does not
use the `actions/deploy-pages` + Pages environment flow — it uses
`peaceiris/actions-gh-pages` to commit straight to `gh-pages`.)

## Local usage

```bash
# backend (seeded)
cd server && npm ci
SEED_DEMO=1 DB_PATH=$(mktemp -d)/app.db PORT=3000 node src/index.js &

# frontend (production build + preview, proxies /api -> :3000)
cd web && npm ci && npm run build
npm run preview -- --port 4173 &

# python deps
python3 -m venv .venv
.venv/bin/pip install -r tests/requirements.txt -r scripts/requirements.txt
.venv/bin/playwright install chromium

# screenshots + report
APP_URL=http://127.0.0.1:4173 .venv/bin/python scripts/screenshots.py
.venv/bin/python scripts/report.py
```
