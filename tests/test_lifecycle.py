"""End-to-end lifecycle test — one ordered test walking the full MVP flow.

Covers signup (first-user-is-admin), admin user creation, job creation,
messaging (shared + internal visibility), quotes (create → approve), and
technician assignment.
"""

import uuid

from conftest import ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME, login, make_client, signup

RUN = uuid.uuid4().hex[:8]


def test_full_lifecycle(backend):
    admin_client = make_client(backend)
    tech_client = make_client(backend)
    client1 = make_client(backend)

    tech_email = f"tech-{RUN}@example.com"
    tech_password = "tech123"
    client1_email = f"client-{RUN}@example.com"

    # 1. Admin Owner signs up (first user → admin).
    admin_user = signup(admin_client, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD)
    assert admin_user["role"] == "admin"
    assert admin_user["id"] > 0
    assert admin_user["email"] == ADMIN_EMAIL

    # 2. Admin adds Tech One (technician).
    r = admin_client.post(
        "/users",
        json={
            "name": "Tech One",
            "email": tech_email,
            "password": tech_password,
            "role": "technician",
        },
    )
    assert r.status_code == 201
    tech_user = r.json()["user"]
    assert tech_user["role"] == "technician"

    # 3. Client One signs up (customer).
    client1_user = signup(client1, "Client One", client1_email, "client123")
    assert client1_user["role"] == "customer"

    # 4. Admin creates a job for Client One with no technician.
    r = admin_client.post(
        "/jobs",
        json={
            "title": "Living Room Carpet Install",
            "description": "Remove and replace living room carpet.",
            "address": "1 Main St, Springfield",
            "customer_id": client1_user["id"],
        },
    )
    assert r.status_code == 201
    job = r.json()["job"]
    assert job["technician_id"] is None
    job_id = job["id"]

    # 5. Client One requests a quote (shared message).
    r = client1.post(
        f"/jobs/{job_id}/messages",
        json={"body": "Could you send me a quote, please?", "visibility": "shared"},
    )
    assert r.status_code == 201
    assert r.json()["message"]["visibility"] == "shared"

    # 6. Admin creates a quote → status `sent`.
    r = admin_client.post(
        f"/jobs/{job_id}/quotes",
        json={
            "items": [
                {
                    "description": "Carpet — living room",
                    "quantity": 180,
                    "unit": "sq ft",
                    "unit_price": 350,
                }
            ]
        },
    )
    assert r.status_code == 201
    quote = r.json()["quote"]
    assert quote["status"] == "sent"
    quote_id = quote["id"]

    # 7. Client One approves, then re-fetch job detail → quote status `approved`.
    r = client1.post(f"/quotes/{quote_id}/approve")
    assert r.status_code == 200
    assert r.json()["quote"]["status"] == "approved"

    detail = client1.get(f"/jobs/{job_id}").json()
    assert detail["quote"]["status"] == "approved"

    # 8. Admin assigns Tech One.
    r = admin_client.patch(f"/jobs/{job_id}", json={"technician_id": tech_user["id"]})
    assert r.status_code == 200
    assert r.json()["job"]["technician_id"] == tech_user["id"]

    # 9. Tech One (now assigned) requests an appointment date.
    login(tech_client, tech_email, tech_password)
    r = tech_client.post(
        f"/jobs/{job_id}/messages",
        json={"body": "Can we schedule installation for Tuesday morning?", "visibility": "shared"},
    )
    assert r.status_code == 201

    # 10. All three parties post shared messages; admin posts an internal note.
    client1.post(
        f"/jobs/{job_id}/messages",
        json={"body": "Shared message from customer", "visibility": "shared"},
    )
    tech_client.post(
        f"/jobs/{job_id}/messages",
        json={"body": "Shared message from technician", "visibility": "shared"},
    )
    admin_client.post(
        f"/jobs/{job_id}/messages",
        json={"body": "Shared message from admin", "visibility": "shared"},
    )
    admin_client.post(
        f"/jobs/{job_id}/messages",
        json={"body": "internal note — subfloor uneven", "visibility": "internal"},
    )

    customer_detail = client1.get(f"/jobs/{job_id}").json()
    admin_detail = admin_client.get(f"/jobs/{job_id}").json()
    tech_detail = tech_client.get(f"/jobs/{job_id}").json()

    # Customer sees only shared messages — no internal notes.
    assert customer_detail["messages"]
    assert all(m["visibility"] == "shared" for m in customer_detail["messages"])
    assert not any(m["visibility"] == "internal" for m in customer_detail["messages"])

    # Admin and technician see the internal note.
    for d in (admin_detail, tech_detail):
        assert any(m["visibility"] == "internal" for m in d["messages"])
