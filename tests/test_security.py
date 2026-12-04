"""Negative / RBAC tests — auth failures, validation, CSRF, and role gating."""

import uuid

import httpx
import pytest

from conftest import ensure_admin, login, make_client, signup

RUN = uuid.uuid4().hex[:8]


@pytest.fixture(scope="module", autouse=True)
def _seed_admin(backend):
    """Ensure the deterministic admin exists before any test in this module runs.

    The first-user bootstrap only grants `admin` when the database is empty, so
    the admin must be created before any other signup (e.g. the duplicate-email
    test) consumes that first slot.
    """
    ensure_admin(backend)


@pytest.fixture(scope="module")
def ctx(backend):
    """One-time setup: an admin, a customer, two technicians, and a job."""
    admin_client = ensure_admin(backend)

    customer_client = make_client(backend)
    customer = signup(customer_client, "Client One", f"client-{RUN}@example.com", "client123")

    tech1_email = f"tech1-{RUN}@example.com"
    tech2_email = f"tech2-{RUN}@example.com"
    tech_password = "tech123"
    tech1 = admin_client.post(
        "/users",
        json={"name": "Tech One", "email": tech1_email, "password": tech_password, "role": "technician"},
    ).json()["user"]
    tech2 = admin_client.post(
        "/users",
        json={"name": "Tech Two", "email": tech2_email, "password": tech_password, "role": "technician"},
    ).json()["user"]

    job = admin_client.post(
        "/jobs",
        json={
            "title": "Bedroom Carpet",
            "description": "Replace bedroom carpet.",
            "address": "2 Oak Ave, Springfield",
            "customer_id": customer["id"],
            "technician_id": tech1["id"],
        },
    ).json()["job"]

    return {
        "base_url": backend,
        "admin": admin_client,
        "customer": customer_client,
        "customer_user": customer,
        "tech1": tech1,
        "tech2": tech2,
        "job": job,
        "tech1_email": tech1_email,
        "tech2_email": tech2_email,
        "tech_password": tech_password,
    }


def test_bad_login_401(backend):
    client = make_client(backend)
    r = client.post("/auth/login", json={"email": "nobody@example.com", "password": "wrongpass"})
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "invalid_credentials"


def test_duplicate_email_signup_409(backend):
    client = make_client(backend)
    email = f"dup-{uuid.uuid4().hex}@example.com"
    signup(client, "Dup One", email, "dup1234")
    r = client.post(
        "/auth/signup", json={"name": "Dup Two", "email": email, "password": "dup1234"}
    )
    assert r.status_code == 409
    assert r.json()["error"]["code"] == "email_taken"


def test_post_users_by_customer_403(ctx):
    r = ctx["customer"].post(
        "/users",
        json={
            "name": "Nope",
            "email": f"nope-{uuid.uuid4().hex}@example.com",
            "password": "nope123",
            "role": "technician",
        },
    )
    assert r.status_code == 403


def test_post_users_role_admin_400(ctx):
    r = ctx["admin"].post(
        "/users",
        json={
            "name": "Nope",
            "email": f"nope-{uuid.uuid4().hex}@example.com",
            "password": "nope123",
            "role": "admin",
        },
    )
    assert r.status_code == 400
    assert r.json()["error"]["code"] == "invalid_role"


def test_internal_message_by_customer_403(ctx):
    r = ctx["customer"].post(
        f"/jobs/{ctx['job']['id']}/messages",
        json={"body": "secret note", "visibility": "internal"},
    )
    assert r.status_code == 403


def test_non_get_without_csrf_403(ctx):
    sid = ctx["admin"].cookies.get("sid")
    assert sid, "admin client should hold a session cookie"
    raw = httpx.Client(base_url=ctx["base_url"])
    r = raw.post(
        "/users",
        json={
            "name": "Nope",
            "email": f"nope-{uuid.uuid4().hex}@example.com",
            "password": "nope123",
            "role": "technician",
        },
        headers={"Cookie": f"sid={sid}"},
    )
    assert r.status_code == 403
    assert r.json()["error"]["code"] == "csrf_failed"


def test_technician_sees_only_assigned_jobs(ctx):
    tech1_client = make_client(ctx["base_url"])
    login(tech1_client, ctx["tech1_email"], ctx["tech_password"])
    tech2_client = make_client(ctx["base_url"])
    login(tech2_client, ctx["tech2_email"], ctx["tech_password"])

    tech1_jobs = tech1_client.get("/jobs").json()["jobs"]
    tech2_jobs = tech2_client.get("/jobs").json()["jobs"]

    # Tech One is assigned to the job and sees it.
    assert any(j["id"] == ctx["job"]["id"] for j in tech1_jobs)
    # Tech Two is not assigned to any job and must not see Tech One's job.
    assert tech2_jobs == []
    assert all(j["id"] != ctx["job"]["id"] for j in tech2_jobs)
