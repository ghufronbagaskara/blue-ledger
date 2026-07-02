"""End-to-end smoke test against the local BlueLedger database.

Run from repo root with:
    pnpm smoke

The script resets demo data before and after the checks so the app remains
clickable with the expected seed state.
"""

from __future__ import annotations

import asyncio
from contextlib import contextmanager

from fastapi.testclient import TestClient

from . import seed
from .main import app


PASSWORD = "password123"


def expect(ok: bool, label: str) -> None:
    if not ok:
        raise AssertionError(label)
    print(f"[OK] {label}")


@contextmanager
def client():
    with TestClient(app) as c:
        yield c


def login(c: TestClient, email: str) -> dict:
    r = c.post("/auth/login", json={"email": email, "password": PASSWORD})
    expect(r.status_code == 200, f"login {email}")
    data = r.json()
    return {"Authorization": f"Bearer {data['access_token']}"}


def main() -> None:
    asyncio.run(seed.main())
    try:
        with client() as c:
            community = login(c, "budi@bl.com")
            buyer = login(c, "corp@bl.com")
            verifier = login(c, "audit@bl.com")

            expect(c.get("/health").status_code == 200, "health endpoint")

            projects = c.get("/projects", headers=community).json()
            expect(len(projects) >= 5, "community sees seeded projects")
            p_active = next(p["id"] for p in projects if p["name"] == "Mangrove Teluk Benoa")
            dash = c.get("/community/dashboard", headers=community)
            expect(dash.status_code == 200 and dash.json()["kpis"]["projects"] >= 5,
                   "community dashboard summary")

            evidence = c.get(f"/projects/{p_active}/evidence", headers=community)
            expect(evidence.status_code == 200 and len(evidence.json()) >= 2, "seeded field evidence")
            add_ev = c.post(
                f"/projects/{p_active}/evidence",
                headers=community,
                json={
                    "type": "photo",
                    "url": "/img/s-a67a57a8a1.png",
                    "lng": 115.219,
                    "lat": -8.792,
                    "exif": {"source": "smoke"},
                },
            )
            expect(add_ev.status_code == 200, "community can add field evidence")
            upload_ev = c.post(
                f"/projects/{p_active}/evidence/upload",
                headers=community,
                data={"type": "photo", "lng": "115.221", "lat": "-8.791"},
                files={"file": ("smoke.png", b"\x89PNG\r\n\x1a\n", "image/png")},
            )
            expect(upload_ev.status_code == 200 and upload_ev.json()["url"].startswith("/uploads/evidence/"),
                   "community can upload evidence file")
            delete_ev = c.delete(
                f"/projects/{p_active}/evidence/{upload_ev.json()['id']}",
                headers=community,
            )
            expect(delete_ev.status_code == 200, "community can delete evidence")

            listings = c.get("/market/listings").json()
            expect(len(listings) >= 1, "market has available listings")
            serial = listings[0]["serial"]
            checkout = c.post("/market/checkout", headers=buyer, json={"serials": [serial], "simulate": True})
            expect(checkout.status_code == 200 and checkout.json()["status"] == "paid", "buyer checkout")
            listings2 = c.get("/market/listings").json()
            pending = c.post("/market/checkout", headers=buyer,
                             json={"serials": [listings2[0]["serial"]], "simulate": False})
            expect(pending.status_code == 200 and pending.json()["status"] == "pending" and pending.json()["payment"],
                   "buyer gateway checkout pending")
            cancel = c.post(f"/market/orders/{pending.json()['order_id']}/cancel", headers=buyer)
            expect(cancel.status_code == 200 and cancel.json()["status"] == "cancelled",
                   "buyer can cancel pending gateway order")
            orders = c.get("/buyer/orders", headers=buyer)
            expect(orders.status_code == 200 and len(orders.json()) >= 2,
                   "buyer order history")
            certs = c.get("/buyer/certificates", headers=buyer)
            expect(certs.status_code == 200 and len(certs.json()) >= 1, "buyer certificate list")
            esg_pdf = c.get("/buyer/esg/report.pdf", headers=buyer)
            expect(esg_pdf.status_code == 200 and esg_pdf.headers["content-type"].startswith("application/pdf"),
                   "buyer ESG PDF report")

            queue = c.get("/verifier/queue", headers=verifier)
            expect(queue.status_code == 200 and len(queue.json()) >= 1, "verifier queue")
            submitted = next((p for p in queue.json() if p["status"] == "submitted"), queue.json()[0])
            pid = submitted["id"]
            compare = c.get(f"/verifier/projects/{pid}/compare", headers=verifier)
            expect(compare.status_code == 200 and compare.json()["field_count"] >= 2, "verifier compare has field evidence")

            review = c.post(f"/projects/{pid}/review", headers=verifier, json={"decision": "start_review"})
            expect(review.status_code == 200 and review.json()["status"] == "under_review", "review transition")
            notifs = c.get("/notifications", headers=community)
            expect(notifs.status_code == 200 and notifs.json()["unread"] >= 1, "community notifications")
            read_all = c.post("/notifications/read-all", headers=community)
            expect(read_all.status_code == 200, "mark notifications read")
            illegal = c.post(f"/projects/{pid}/review", headers=verifier, json={"decision": "start_review"})
            expect(illegal.status_code == 409, "illegal review transition returns 409")
            no_note = c.post(f"/projects/{pid}/review", headers=verifier, json={"decision": "request_changes"})
            expect(no_note.status_code == 400, "negative review requires note")
            revise = c.post(
                f"/projects/{pid}/review",
                headers=verifier,
                json={"decision": "request_changes", "note": "Tambahkan foto GPS dari sisi timur polygon."},
            )
            expect(revise.status_code == 200 and revise.json()["status"] == "submitted",
                   "review note sent to community")

            methodology = c.get("/methodology", headers=verifier)
            expect(methodology.status_code == 200, "methodology read")
            factors = methodology.json()["carbon_factors"]
            factors["agb_t_per_ha"] = float(factors["agb_t_per_ha"]) + 5
            update = c.put("/methodology", headers=verifier, json={"carbon_factors": factors})
            expect(update.status_code == 200 and update.json()["tco2e_per_ha"] > methodology.json()["tco2e_per_ha"],
                   "methodology factor changes tCO2e/ha")

            copilot_index = c.post("/copilot/index", headers=community)
            expect(copilot_index.status_code == 200 and copilot_index.json()["indexed"] >= 10, "copilot index")
            copilot_ask = c.post("/copilot/ask", headers=community, json={"question": "Proyek mana yang punya kredit terbit?"})
            expect(copilot_ask.status_code == 200 and copilot_ask.json()["sources"], "copilot ask")

            chain = c.get("/registry/ledger/verify")
            expect(chain.status_code == 200 and chain.json()["intact"], "ledger hash-chain intact")
    finally:
        asyncio.run(seed.main())


if __name__ == "__main__":
    main()
