"""Demo seed — one command to populate a clickable BlueLedger.

    cd services/api && python -m app.seed

Wipes all data (keeps methodology_configs), self-applies the Phase 3 migration
(idempotent), then inserts production-like demo activity: 20+ users, many
community projects, MRV/evidence, market listings, paid/pending/cancelled
orders, certificates, payouts, notifications, a hash-chain ledger, copilot
index, and deforestation alerts.

Logins (password = "password123"):
  community  budi@bl.com     buyer  corp@bl.com     verifier  audit@bl.com
"""

import asyncio
import datetime as dt
import json
import secrets
import uuid
from pathlib import Path

import asyncpg

from .config import settings
from .mrv import carbon
from . import ledger
from .security import hash_password

PASSWORD = "password123"
MIGRATION = Path(__file__).resolve().parents[3] / "db" / "migrations" / "01-phase3.sql"


def square(lng: float, lat: float, d: float = 0.02) -> str:
    """Closed GeoJSON polygon ring (~few hundred ha) as a JSON string."""
    ring = [[lng, lat], [lng + d, lat], [lng + d, lat + d], [lng, lat + d], [lng, lat]]
    return json.dumps({"type": "Polygon", "coordinates": [ring]})


class Chain:
    """Walks the ledger hash-chain so seeded events verify like real ones."""

    def __init__(self):
        self.prev = None

    async def append(self, c, etype, eid, action, actor, payload):
        h = ledger.event_hash(self.prev, ledger.record(etype, eid, action, payload))
        await c.execute(
            """insert into ledger_events(entity_type,entity_id,action,actor_id,hash,prev_hash,payload)
               values($1,$2,$3,$4,$5,$6,$7)""",
            etype, eid, action, actor, h, self.prev, json.dumps(payload))
        self.prev = h
        return h


async def _user(c, email, role, name) -> uuid.UUID:
    uid = await c.fetchval(
        "insert into users(email,password_hash,role) values($1,$2,$3) returning id",
        email, hash_password(PASSWORD), role)
    await c.execute("insert into profiles(user_id,display_name) values($1,$2)", uid, name)
    return uid


async def _project(c, org, name, activity, status, lng, lat) -> tuple[uuid.UUID, float]:
    pid = await c.fetchval(
        """insert into projects(owner_org_id,name,activity_type,status,methodology,price_per_tco2e)
           values($1,$2,$3,$4,'Tier-1 Blue Carbon',$5) returning id""",
        org, name, activity, status, 300000)
    area = await c.fetchval(
        """insert into project_geometries(project_id,boundary,area_ha)
           values($1, ST_SetSRID(ST_GeomFromGeoJSON($2),4326),
                  ST_Area(ST_SetSRID(ST_GeomFromGeoJSON($2),4326)::geography)/10000)
           returning area_ha""", pid, square(lng, lat))
    return pid, float(area)


async def _issue_credit(c, chain: Chain, pid, project, actor, vintage, tco2e, price=300000):
    issuable = round(tco2e * 0.85, 2)
    serial = f"BL-{vintage}-{secrets.token_hex(4).upper()}"
    batch = await c.fetchval(
        """insert into credit_batches(project_id,vintage_year,tco2e,buffer_pct,
               issuable_credits,methodology) values($1,$2,$3,15,$4,'Tier-1 Blue Carbon')
           returning id""", pid, vintage, tco2e, issuable)
    h = await chain.append(c, "credit_batch", batch, "issue", actor,
                           {"project": project, "vintage": vintage,
                            "serial": serial, "issuable_credits": issuable})
    await c.execute("update credit_batches set hash=$1 where id=$2", h, batch)
    cid = await c.fetchval(
        "insert into credits(batch_id,serial,status,quantity) values($1,$2,'available',$3) returning id",
        batch, serial, issuable)
    await c.execute(
        """insert into listings(batch_id,price_per_tco2e,available_qty,pricing_model)
           values($1,$2,$3,'fixed')""", batch, price, issuable)
    return {"serial": serial, "credit_id": cid, "qty": issuable, "price_per_tco2e": price,
            "project": project, "vintage": vintage}


async def _mrv(c, pid, area_ha, ndvi, health, days_ago=2, mangrove_frac=0.8) -> dict:
    mangrove = round(area_ha * mangrove_frac, 2)
    co2 = carbon.estimate(mangrove)
    run = await c.fetchval(
        """insert into mrv_runs(project_id,source,period_start,period_end)
           values($1,'sentinel-2-l2a',$2,$3) returning id""",
        pid, dt.date.today() - dt.timedelta(days=30), dt.date.today())
    await c.execute(
        """insert into mrv_results(mrv_run_id,mangrove_area_ha,ndvi_mean,health_class,
               tco2e,tco2e_low,tco2e_high,model_version,metrics)
           values($1,$2,$3,$4,$5,$6,$7,'rf-ndvi-v1',$8)""",
        run, mangrove, ndvi, health, co2["tco2e"], co2["tco2e_low"], co2["tco2e_high"],
        json.dumps({"coverage_pct": round(mangrove_frac * 100, 1),
                    "tco2e_per_ha": co2["tco2e_per_ha"],
                    "scene_date": (dt.date.today() - dt.timedelta(days=days_ago)).isoformat()}))
    return {"mangrove": mangrove, **co2, "ndvi": ndvi, "health": health}


async def _evidence(c, pid, kind, url, lng, lat, days_ago=3):
    await c.execute(
        """insert into project_evidences(project_id,type,url,gps,exif,captured_at)
           values($1,$2,$3,ST_SetSRID(ST_MakePoint($4,$5),4326),$6,$7)""",
        pid, kind, url, lng, lat,
        json.dumps({"device": "Android field kit", "accuracy_m": 8, "offline": False}),
        dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=days_ago),
    )


async def _timeseries(c, pid, base_area, points, decline=False):
    today = dt.date.today()
    for i in range(points):
        d = today - dt.timedelta(days=30 * (points - 1 - i))
        # gentle growth, or a sharp drop on the last frame if decline
        area = base_area * (0.9 + 0.03 * i)
        if decline and i == points - 1:
            area = base_area * 0.7
        await c.execute(
            "insert into mrv_timeseries(project_id,date,area_ha,ndvi_mean) values($1,$2,$3,$4)",
            pid, d, round(area, 2), round(0.55 + 0.02 * i, 3))


def summary(name, activity, org, area, status, tco2e, ndvi, health, issued=0, serials=""):
    bits = [activity, f"oleh {org}", f"luas {area:.1f} ha", f"status {status}",
            f"serapan {tco2e:,.0f} tCO2e", f"NDVI {ndvi:.3f}, kesehatan {health}"]
    if issued:
        bits.append(f"kredit terbit {issued:,.0f} tCO2e")
        if serials:
            bits.append(f"serial {serials}")
    return f"Proyek «{name}» — " + ", ".join(bits) + "."


async def main():
    conn = await asyncpg.connect(settings.database_url)
    try:
        if MIGRATION.exists():
            await conn.execute(MIGRATION.read_text())  # idempotent — self-heal old volumes
        await conn.execute("truncate users cascade; truncate embeddings;")

        async with conn.transaction():
            community = await _user(conn, "budi@bl.com", "community", "Koperasi Bahari Lestari")
            buyer = await _user(conn, "corp@bl.com", "buyer", "PT Nusantara Hijau")
            verifier = await _user(conn, "audit@bl.com", "verifier", "Verifikator BlueLedger")
            await _user(conn, "admin@bl.com", "admin", "Admin BlueLedger")
            org = await conn.fetchval(
                "insert into organizations(type,name,owner_id) values('community',$1,$2) returning id",
                "Koperasi Bahari Lestari", community)
            community_orgs = [org]
            for email, name, org_name in [
                ("sari@bl.com", "Sari Pesisir", "Pokmaswas Segara Hijau"),
                ("hasan@bl.com", "Hasan Muara", "Koperasi Rimba Jaya"),
                ("lina@bl.com", "Lina Bakau", "Lembaga Desa Pesisir Berau"),
                ("made@bl.com", "Made Benoa", "Yayasan Teluk Lestari"),
                ("ratna@bl.com", "Ratna Cilacap", "Kelompok Tani Mina Lestari"),
                ("agus@bl.com", "Agus Demak", "Forum Pantura Hijau"),
                ("nur@bl.com", "Nur Wakatobi", "Komunitas Laut Teduh"),
            ]:
                uid = await _user(conn, email, "community", name)
                oid = await conn.fetchval(
                    "insert into organizations(type,name,owner_id) values('community',$1,$2) returning id",
                    org_name, uid)
                community_orgs.append(oid)
            buyers = [buyer]
            for email, name in [
                ("rina@bl.com", "PT Samudra Netral Karbon"),
                ("keuangan@bl.com", "Bank Hijau Nusantara"),
                ("sustainability@bl.com", "Hotel Archipelago Bali"),
                ("procurement@bl.com", "PT Logistik Timur"),
                ("esg@bl.com", "Garuda Pangan Lestari"),
                ("impact@bl.com", "Kilang Energi Bersih"),
                ("carbon@bl.com", "Dana Pensiun Harmoni"),
                ("ops@bl.com", "Pelabuhan Nusantara"),
                ("buyer9@bl.com", "Retail Hijau Indonesia"),
                ("buyer10@bl.com", "Tekstil Sirkular Bandung"),
            ]:
                buyers.append(await _user(conn, email, "buyer", name))
            for email, name in [
                ("maya.audit@bl.com", "Maya Reviewer"),
                ("dimas.audit@bl.com", "Dimas Verifier"),
            ]:
                await _user(conn, email, "verifier", name)
            chain = Chain()

            # 1) Active project with issued credits + a buyer purchase
            p1, a1 = await _project(conn, org, "Mangrove Teluk Benoa", "konservasi", "active", 115.21, -8.80)
            m1 = await _mrv(conn, p1, a1, 0.71, "healthy")
            await _evidence(conn, p1, "photo", "/img/s-a67a57a8a1.png", 115.218, -8.793, 5)
            await _evidence(conn, p1, "transect", "/img/s-6278345c5c.png", 115.224, -8.787, 4)
            await _timeseries(conn, p1, m1["mangrove"], 5)
            serials = []
            for vintage in (2024, 2025):
                serials.append(await _issue_credit(conn, chain, p1, "Mangrove Teluk Benoa",
                                                   community, vintage, m1["tco2e"], 300000))

            # buyer buys the 2024 serial → order + certificate + sold
            bs, bcid, bqty = serials[0]["serial"], serials[0]["credit_id"], serials[0]["qty"]
            price = round(bqty * serials[0]["price_per_tco2e"], 2)
            order = await conn.fetchval(
                "insert into orders(buyer_id,total,status,payment_ref) values($1,$2,'paid',$3) returning id",
                buyer, price, f"SIM-{secrets.token_hex(5).upper()}")
            await conn.execute("update credits set status='sold', owner_id=$1 where id=$2", buyer, bcid)
            await conn.execute(
                "insert into order_items(order_id,credit_id,price) values($1,$2,$3)", order, bcid, price)
            ph = await chain.append(conn, "credit", bcid, "purchase", buyer,
                                    {"serial": bs, "project": "Mangrove Teluk Benoa", "price": price})
            await conn.execute(
                "insert into certificates(order_id,credit_id,type,serial,hash) values($1,$2,'purchase',$3,$4)",
                order, bcid, bs, ph)

            # 2) Submitted project — sits in the verifier queue
            p2, a2 = await _project(conn, org, "Restorasi Delta Mahakam", "restorasi", "submitted", 117.5, -0.70)
            m2 = await _mrv(conn, p2, a2, 0.58, "moderate")
            await _evidence(conn, p2, "photo", "/img/s-fd3d4c30a5.png", 117.511, -0.691, 6)
            await _evidence(conn, p2, "seedling_plot", "/img/s-c8af49b619.png", 117.517, -0.684, 3)
            await _timeseries(conn, p2, m2["mangrove"], 4)

            # 3) Monitoring project with a deforestation dip + open alert
            p3, a3 = await _project(conn, org, "Hutan Bakau Berau", "konservasi", "monitoring", 117.9, 2.05)
            m3 = await _mrv(conn, p3, a3, 0.64, "healthy")
            await _evidence(conn, p3, "photo", "/img/s-f4683a40fb.png", 117.911, 2.061, 7)
            await _evidence(conn, p3, "incident", "/img/s-446f85879b.png", 117.918, 2.068, 1)
            await _timeseries(conn, p3, m3["mangrove"], 5, decline=True)
            await conn.execute(
                """insert into mrv_alerts(project_id,type,severity,delta,status)
                   values($1,'deforestation','high',22.2,'open')""", p3)

            # 4) Rejected project — demonstrates review history/negative state
            p4, a4 = await _project(conn, org, "Rehabilitasi Pesisir Demak", "penanaman", "rejected", 110.62, -6.88)
            m4 = await _mrv(conn, p4, a4, 0.33, "degraded", mangrove_frac=0.45)
            await _evidence(conn, p4, "photo", "/img/s-03f1aa657b.png", 110.628, -6.873, 9)
            await _timeseries(conn, p4, m4["mangrove"], 3)
            await conn.execute(
                """insert into audit_logs(actor_id,action,entity,meta)
                   values($1,'review:reject','project',$2)""",
                community,
                json.dumps({"project": "Rehabilitasi Pesisir Demak",
                            "note": "Koordinat bukti belum menutup sisi utara polygon."}))

            # 5) Under-review project — keeps queue richer for verifier demo
            p5, a5 = await _project(conn, org, "Koridor Mangrove Cilacap", "restorasi", "under_review", 109.01, -7.69)
            m5 = await _mrv(conn, p5, a5, 0.52, "moderate", mangrove_frac=0.68)
            await _evidence(conn, p5, "transect", "/img/s-c8af49b619.png", 109.018, -7.684, 2)
            await _evidence(conn, p5, "photo", "/img/s-fd3d4c30a5.png", 109.024, -7.688, 1)
            await _timeseries(conn, p5, m5["mangrove"], 4)

            issued = list(serials)
            project_index = [
                ("Mangrove Teluk Benoa", "konservasi", a1, "active", m1, sum(s["qty"] for s in serials),
                 ", ".join(s["serial"] for s in serials)),
                ("Restorasi Delta Mahakam", "restorasi", a2, "submitted", m2, 0, ""),
                ("Hutan Bakau Berau", "konservasi", a3, "monitoring", m3, 0, ""),
                ("Rehabilitasi Pesisir Demak", "penanaman", a4, "rejected", m4, 0, ""),
                ("Koridor Mangrove Cilacap", "restorasi", a5, "under_review", m5, 0, ""),
            ]
            extra_specs = [
                ("Padang Lamun Sumbawa", "konservasi", "active", 117.42, -8.73, 0.69, "healthy", 0.74, 315000, community_orgs[1]),
                ("Mangrove Muna Barat", "restorasi", "active", 122.48, -4.86, 0.62, "healthy", 0.71, 295000, community_orgs[2]),
                ("Teluk Youtefa Jayapura", "konservasi", "monitoring", 140.72, -2.55, 0.49, "moderate", 0.58, 340000, community_orgs[3]),
                ("Muara Gembong Bekasi", "restorasi", "verified", 107.02, -6.03, 0.57, "moderate", 0.65, 285000, community_orgs[4]),
                ("Karimunjawa Blue Belt", "konservasi", "active", 110.43, -5.83, 0.73, "healthy", 0.82, 360000, community_orgs[5]),
                ("Teluk Kupang Mangrove", "penanaman", "submitted", 123.58, -10.16, 0.41, "degraded", 0.48, 260000, community_orgs[6]),
                ("Wakatobi Seagrass Guard", "konservasi", "active", 123.89, -5.31, 0.67, "healthy", 0.76, 330000, community_orgs[7]),
                ("Segara Anakan Cilacap", "restorasi", "under_review", 108.83, -7.67, 0.55, "moderate", 0.63, 305000, community_orgs[0]),
                ("Pesisir Rote Ndao", "konservasi", "active", 123.06, -10.73, 0.60, "healthy", 0.69, 275000, community_orgs[1]),
            ]
            for i, (name, act, status, lng, lat, ndvi, health, frac, price_ton, owner_org) in enumerate(extra_specs):
                pid_extra, area_extra = await _project(conn, owner_org, name, act, status, lng, lat)
                m_extra = await _mrv(conn, pid_extra, area_extra, ndvi, health, mangrove_frac=frac)
                await _evidence(conn, pid_extra, "photo", "/img/s-a67a57a8a1.png", lng + 0.008, lat + 0.007, 2 + i)
                await _evidence(conn, pid_extra, "transect", "/img/s-6278345c5c.png", lng + 0.014, lat + 0.012, 1 + i)
                await _timeseries(conn, pid_extra, m_extra["mangrove"], 5, decline=(status == "monitoring"))
                owner_user = await conn.fetchval("select owner_id from organizations where id=$1", owner_org)
                project_serials = []
                if status in ("active", "verified", "monitoring"):
                    for vintage in (2025, 2026):
                        issued_item = await _issue_credit(conn, chain, pid_extra, name, owner_user,
                                                          vintage, m_extra["tco2e"], price_ton)
                        issued.append(issued_item)
                        project_serials.append(issued_item["serial"])
                if status == "monitoring":
                    await conn.execute(
                        """insert into mrv_alerts(project_id,type,severity,delta,status)
                           values($1,'deforestation','medium',8.7,'open')""", pid_extra)
                project_index.append((name, act, area_extra, status, m_extra,
                                      sum(x["qty"] for x in issued if x["project"] == name),
                                      ", ".join(project_serials)))

            available_issued = [x for x in issued if x["credit_id"] != bcid]
            # Several successful purchases across different buyers.
            for buyer_id, item in zip(buyers[1:7], available_issued[:6]):
                total = round(item["qty"] * item["price_per_tco2e"], 2)
                oid = await conn.fetchval(
                    "insert into orders(buyer_id,total,status,payment_ref,created_at) values($1,$2,'paid',$3,$4) returning id",
                    buyer_id, total, f"SIM-{secrets.token_hex(5).upper()}",
                    dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=10 - buyers.index(buyer_id)))
                await conn.execute("update credits set status='sold', owner_id=$1 where id=$2", buyer_id, item["credit_id"])
                await conn.execute(
                    "update listings set available_qty=0 where batch_id=(select batch_id from credits where id=$1)",
                    item["credit_id"])
                await conn.execute("insert into order_items(order_id,credit_id,price) values($1,$2,$3)",
                                   oid, item["credit_id"], total)
                ph = await chain.append(conn, "credit", item["credit_id"], "purchase", buyer_id,
                                        {"serial": item["serial"], "project": item["project"], "price": total})
                await conn.execute(
                    "insert into certificates(order_id,credit_id,type,serial,hash) values($1,$2,'purchase',$3,$4)",
                    oid, item["credit_id"], item["serial"], ph)

            # Pending gateway transactions reserve credits and hide their listings.
            for buyer_id, item in zip(buyers[7:9], available_issued[6:8]):
                total = round(item["qty"] * item["price_per_tco2e"], 2)
                oid = await conn.fetchval(
                    "insert into orders(buyer_id,total,status,payment_ref,created_at) values($1,$2,'pending',$3,$4) returning id",
                    buyer_id, total, f"BLPAY-{secrets.token_hex(5).upper()}",
                    dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=8 + buyers.index(buyer_id)))
                await conn.execute("update credits set status='reserved', owner_id=$1 where id=$2", buyer_id, item["credit_id"])
                await conn.execute(
                    "update listings set available_qty=0 where batch_id=(select batch_id from credits where id=$1)",
                    item["credit_id"])
                await conn.execute("insert into order_items(order_id,credit_id,price) values($1,$2,$3)",
                                   oid, item["credit_id"], total)

            # Cancelled transactions keep an audit-like order record but release inventory.
            for buyer_id, item in zip(buyers[9:11], available_issued[8:10]):
                total = round(item["qty"] * item["price_per_tco2e"], 2)
                oid = await conn.fetchval(
                    "insert into orders(buyer_id,total,status,payment_ref,created_at) values($1,$2,'cancelled',$3,$4) returning id",
                    buyer_id, total, f"CANCEL-{secrets.token_hex(4).upper()}",
                    dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=3))
                await conn.execute("insert into order_items(order_id,credit_id,price) values($1,$2,$3)",
                                   oid, item["credit_id"], total)

            await conn.execute(
                """insert into payouts(org_id,amount,status,method,requested_at)
                   values($1,12500000,'paid','bank_transfer',$2),
                         ($1,3750000,'pending','bank_transfer',$3)""",
                org,
                dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=21),
                dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=2))
            await conn.execute(
                """insert into notifications(user_id,channel,type,payload,created_at)
                   values($1,'inapp','review',$2,$3),
                         ($1,'inapp','alert',$4,$5)""",
                community,
                json.dumps({"project": "Koridor Mangrove Cilacap", "status": "under_review",
                            "note": "Verifier sedang memeriksa bukti transek."}),
                dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=6),
                json.dumps({"project": "Hutan Bakau Berau", "severity": "high",
                            "note": "Area turun 22.2% dari puncak time-series."}),
                dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=2))

            # copilot index (keyword content)
            for name, act, area, status, m, iss, sers in project_index:
                await conn.execute(
                    "insert into embeddings(source_type,source_id,content) values('project',$1,$2)",
                    uuid.uuid4(),
                    summary(name, act, "Koperasi Bahari Lestari", area, status,
                            m["tco2e"], m["ndvi"], m["health"], iss, sers))

        counts = {t: await conn.fetchval(f"select count(*) from {t}")
                  for t in ("users", "projects", "project_evidences", "credits", "listings",
                            "orders", "ledger_events", "embeddings")}
        print("[OK] Seed selesai.")
        for t, n in counts.items():
            print(f"  {t:<14} {n}")
        print('\nLogin (password "password123"):')
        print("  community  budi@bl.com\n  buyer      corp@bl.com\n  verifier   audit@bl.com")
    finally:
        await conn.close()


if __name__ == "__main__":
    asyncio.run(main())
