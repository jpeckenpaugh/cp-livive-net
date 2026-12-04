"""Shared pytest fixtures and helpers for the cp.livive.net API test suite.

The suite spins up a fresh backend (Node + better-sqlite3) on a free port with a
temporary SQLite database, or reuses an already-running backend when the
`API_BASE_URL` environment variable is set.
"""

import os
import shutil
import socket
import subprocess
import tempfile
import time
import uuid
from pathlib import Path

import httpx
import pytest

REPO_ROOT = Path(__file__).resolve().parent.parent
SERVER_DIR = REPO_ROOT / "server"

# The deterministic admin account shared across test modules. With a fresh
# database the first signup becomes admin; on a shared (already-seeded) backend
# `ensure_admin` simply logs in with these known credentials.
ADMIN_NAME = "Admin Owner"
ADMIN_EMAIL = "admin@cp.livive.net"
ADMIN_PASSWORD = "admin123"


def _free_port():
    """Return a currently-free TCP port on 127.0.0.1."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def _wait_for_health(base_url, proc, timeout=20.0):
    """Poll GET /health until the backend responds (or fail with a clear error)."""
    deadline = time.monotonic() + timeout
    last_error = None
    while time.monotonic() < deadline:
        if proc.poll() is not None:
            out = ""
            if proc.stdout is not None:
                try:
                    out = proc.stdout.read()
                except Exception:  # noqa: BLE001
                    out = "<unreadable>"
            raise RuntimeError(
                f"Backend exited early (exit code {proc.returncode}):\n{out}"
            )
        try:
            resp = httpx.get(f"{base_url}/health", timeout=1.0)
            if resp.status_code == 200:
                return
        except Exception as exc:  # noqa: BLE001 — connection refused while booting
            last_error = exc
        time.sleep(0.1)
    raise RuntimeError(
        f"Backend did not become healthy within {timeout}s: {last_error}"
    )


@pytest.fixture(scope="session")
def backend():
    """Provide a running backend and return its base URL.

    If `API_BASE_URL` is set, it is used directly (an already-running backend is
    assumed). Otherwise a fresh backend is spawned on a free port with a temp
    SQLite database (`SEED_DEMO=0`), and torn down afterwards.
    """
    explicit = os.environ.get("API_BASE_URL")
    if explicit:
        yield explicit.rstrip("/")
        return

    if not (SERVER_DIR / "node_modules").exists():
        pytest.exit(
            "server/node_modules is missing — run `cd server && npm install` first",
            returncode=1,
        )

    port = _free_port()
    tmpdir = tempfile.mkdtemp(prefix="cp-livive-tests-")
    db_path = os.path.join(tmpdir, "app.db")
    env = {
        **os.environ,
        "PORT": str(port),
        "DB_PATH": db_path,
        "SEED_DEMO": "0",
        "SESSION_SECRET": uuid.uuid4().hex,
    }
    proc = subprocess.Popen(
        ["node", str(SERVER_DIR / "src" / "index.js")],
        cwd=str(SERVER_DIR),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )
    base_url = f"http://127.0.0.1:{port}"
    try:
        _wait_for_health(base_url, proc)
        yield base_url
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait(timeout=5)
        shutil.rmtree(tmpdir, ignore_errors=True)


def make_client(base_url):
    """Return an httpx.Client bound to `base_url`.

    Every non-GET request automatically gets the `X-Requested-With:
    XMLHttpRequest` header required by the backend's CSRF protection. Cookies
    are kept in the client's cookie jar (the `sid` session cookie persists).
    """
    client = httpx.Client(base_url=base_url)

    def _add_csrf_header(request):
        if request.method.upper() not in ("GET", "HEAD", "OPTIONS"):
            request.headers.setdefault("X-Requested-With", "XMLHttpRequest")

    client.event_hooks["request"].append(_add_csrf_header)
    return client


def _attach_session(client, response):
    """Persist the `sid` session cookie onto `client`.

    The backend marks the cookie `Secure`, and httpx stores it but refuses to
    send it over plain http. Re-set it as a non-secure cookie so subsequent
    requests on this client are actually authenticated.
    """
    sid = response.cookies.get("sid")
    if not sid:
        return
    client.cookies.set("sid", sid, domain=client.base_url.host, path="/")


def signup(client, name, email, password):
    """Sign up and leave `client` authenticated. Returns the `{user}` dict."""
    response = client.post(
        "/auth/signup", json={"name": name, "email": email, "password": password}
    )
    response.raise_for_status()
    _attach_session(client, response)
    return response.json()["user"]


def login(client, email, password):
    """Log in and leave `client` authenticated. Returns the `{user}` dict."""
    response = client.post("/auth/login", json={"email": email, "password": password})
    response.raise_for_status()
    _attach_session(client, response)
    return response.json()["user"]


def ensure_admin(base_url):
    """Return an authenticated admin client.

    Logs in with the deterministic admin account; if it does not exist yet (a
    fresh database), signs it up — the first-user bootstrap makes it admin.
    """
    client = make_client(base_url)
    response = client.post(
        "/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
    )
    if response.status_code == 200:
        _attach_session(client, response)
        return client
    user = signup(client, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD)
    assert user["role"] == "admin", "first user must bootstrap as admin"
    return client


@pytest.fixture
def client(backend):
    """A fresh, unauthenticated client (suitable for signup/login)."""
    return make_client(backend)
