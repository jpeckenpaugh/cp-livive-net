#!/usr/bin/env python3
"""Capture key cp.livive.net views as PNG screenshots (Playwright + Chromium).

Drives the app end-to-end against a seeded backend + served frontend. The base
URL is taken from the `APP_URL` env var (default ``http://127.0.0.1:4173``), which
is expected to be the Vite preview server that proxies ``/api/*`` to the backend.

Screenshots are written to ``artifacts/screenshots/`` as PNG. Each authenticated
view logs in via the login form first (email + password, then wait for the role
redirect). If a selector is never found the run still emits a screenshot and logs
a warning — a missing selector is not fatal.

A plain-text DOM snapshot for each view is written to ``artifacts/text/*.txt``
for the Markdown build report (which has no visual screenshots).

Usage:
    APP_URL=http://127.0.0.1:4173 python scripts/screenshots.py
"""

import os
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import TimeoutError as PWTimeout, sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent
APP_URL = os.environ.get("APP_URL", "http://127.0.0.1:4173").rstrip("/")
OUT_DIR = REPO_ROOT / "artifacts" / "screenshots"
TEXT_DIR = REPO_ROOT / "artifacts" / "text"

# (filename, role, path, wait_selector, email, password)
# role/email/password are None for the unauthenticated login view.
VIEWS = [
    ("login.png", None, "/login", ".login__card", None, None),
    (
        "admin-dashboard.png",
        "admin",
        "/admin",
        ".job-list",
        "admin@cp.livive.net",
        "admin123",
    ),
    (
        "admin-job-detail.png",
        "admin",
        "/admin/jobs/1",
        ".job-head",
        "admin@cp.livive.net",
        "admin123",
    ),
    (
        "technician-dashboard.png",
        "technician",
        "/technician",
        ".job-list",
        "tech1@cp.livive.net",
        "tech123",
    ),
    (
        "customer-dashboard.png",
        "customer",
        "/customer",
        ".job-list",
        "client1@cp.livive.net",
        "client123",
    ),
    (
        "customer-quote.png",
        "customer",
        "/customer/jobs/1",
        ".quote",
        "client1@cp.livive.net",
        "client123",
    ),
]

LOGIN_TIMEOUT_MS = 15_000
SELECTOR_TIMEOUT_MS = 10_000
NAV_TIMEOUT_MS = 30_000

# Session cookie issued by the backend (see server/src/routes/auth.js).
COOKIE_NAME = "sid"


def log(msg: str) -> None:
    print(msg, flush=True)


def warn(msg: str) -> None:
    print(f"[warn] {msg}", file=sys.stderr, flush=True)


def extract_sid(set_cookie_header: str) -> str | None:
    """Pull the `sid` token out of a `Set-Cookie` response header."""
    if not set_cookie_header:
        return None
    match = re.search(r"(?:^|;\s*)sid=([^;]+)", set_cookie_header)
    return match.group(1) if match else None


def login_via_form(page, email: str, password: str, role: str) -> bool:
    """Fill + submit the login form and wait for the role redirect."""
    page.goto(f"{APP_URL}/login", wait_until="networkidle", timeout=NAV_TIMEOUT_MS)
    page.fill("input[type=email]", email)
    page.fill("input[type=password]", password)
    with page.expect_navigation(wait_until="networkidle", timeout=LOGIN_TIMEOUT_MS):
        page.click("button[type=submit]")
    # The SPA redirects to /<role> on success and back to /login on failure.
    return f"/{role}" in page.url


def login_via_api(context, page, email: str, password: str) -> bool:
    """Fallback: log in via the API and inject a non-Secure `sid` cookie.

    The backend marks the session cookie `Secure`; over plain ``http://127.0.0.1``
    some Chromium builds refuse to store/send it, so the form login can leave the
    browser unauthenticated. This injects the token directly as a normal cookie so
    the screenshots see real data regardless.
    """
    try:
        resp = context.request.post(
            f"{APP_URL}/api/auth/login", data={"email": email, "password": password}
        )
    except Exception as exc:  # noqa: BLE001
        warn(f"API login failed for {email}: {exc}")
        return False
    if resp.status != 200:
        warn(f"API login for {email} returned {resp.status}")
        return False

    token = extract_sid(resp.headers.get("set-cookie", ""))
    if not token:
        warn(f"No sid cookie returned for {email}")
        return False

    host = urlsplit(APP_URL).hostname or "127.0.0.1"
    context.add_cookies(
        [
            {
                "name": COOKIE_NAME,
                "value": token,
                "domain": host,
                "path": "/",
                "httpOnly": True,
                "sameSite": "Lax",
            }
        ]
    )
    return True


def capture(page, filename: str, path: str, selector: str | None) -> None:
    page.goto(f"{APP_URL}{path}", wait_until="networkidle", timeout=NAV_TIMEOUT_MS)
    if selector:
        try:
            page.wait_for_selector(selector, timeout=SELECTOR_TIMEOUT_MS)
        except PWTimeout:
            warn(f"selector {selector!r} not found for {filename} — screenshotting anyway")
    # Small settle so late fonts/layout settle before the capture.
    page.wait_for_timeout(600)
    page.screenshot(path=str(OUT_DIR / filename), full_page=True)


def save_text_snapshot(page, filename: str) -> Path:
    """Write the rendered DOM text for this view as plain text.

    ``innerText`` respects layout/visibility and gives us readable line breaks
    without dragging in hidden elements, scripts, or styles.
    """
    rendered = page.evaluate(
        """() => {
            const normalize = (value) => value
                .replace(/\\u00a0/g, ' ')
                .replace(/[ \\t]+\\n/g, '\\n')
                .replace(/\\n{3,}/g, '\\n\\n')
                .trim();
            const text = document.body ? normalize(document.body.innerText) : '';
            return { title: document.title || '', path: location.pathname, text };
        }"""
    )
    stem = Path(filename).stem
    out_path = TEXT_DIR / f"{stem}.txt"
    header = f"{rendered['title']}\n{rendered['path']}\n\n".lstrip()
    out_path.write_text(f"{header}{rendered['text']}\n", encoding="utf-8")
    return out_path


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    TEXT_DIR.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        produced = 0
        texts = 0
        for filename, role, path, selector, email, password in VIEWS:
            context = browser.new_context(
                viewport={"width": 1440, "height": 900},
                device_scale_factor=1,
            )
            page = context.new_page()
            try:
                if role and email and password:
                    if not login_via_form(page, email, password, role):
                        warn(
                            f"form login did not reach /{role} for {email}; "
                            "falling back to API login"
                        )
                        if not login_via_api(context, page, email, password):
                            warn(f"could not authenticate as {email}")
                        else:
                            log(f"authenticated as {email} (API fallback)")
                capture(page, filename, path, selector)
                produced += 1
                log(f"captured {filename}")
                try:
                    text_path = save_text_snapshot(page, filename)
                    texts += 1
                    log(f"wrote text snapshot {text_path.name}")
                except Exception as exc:  # noqa: BLE001
                    warn(f"failed to write text snapshot for {filename}: {exc}")
            except PWTimeout as exc:
                warn(f"timeout capturing {filename}: {exc}")
            except Exception as exc:  # noqa: BLE001
                warn(f"failed to capture {filename}: {exc}")
            finally:
                context.close()

        browser.close()

    log(f"Done: {produced}/{len(VIEWS)} screenshots written to {OUT_DIR}")
    log(f"Done: {texts}/{len(VIEWS)} text snapshots written to {TEXT_DIR}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
