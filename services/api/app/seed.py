"""Demo seed — one command to populate a clickable BlueLedger.

    cd services/api && python -m app.seed

Wipes all data (keeps methodology_configs), self-applies the Phase 3 migration
(idempotent), then inserts 3 logins, 3 projects with geometry + MRV results,
issued credits + marketplace listings, a buyer purchase with certificate, a
hash-chained ledger, copilot index, and a deforestation alert.

Logins (password = "password123"):
  community  budi@demo.bl     buyer  corp@demo.bl     verifier  audit@demo.bl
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
            community = await _user(conn, "budi@demo.bl", "community", "Koperasi Bahari Lestari")
            buyer = await _user(conn, "corp@demo.bl", "buyer", "PT Nusantara Hijau")
            await _user(conn, "audit@demo.bl", "verifier", "Verifikator BlueLedger")
            org = await conn.fetchval(
                "insert into organizations(type,name,owner_id) values('community',$1,$2) returning id",
                "Koperasi Bahari Lestari", community)
            chain = Chain()

            # 1) Active project with issued credits + a buyer purchase
            p1, a1 = await _project(conn, org, "Mangrove Teluk Benoa", "konservasi", "active", 115.21, -8.80)
            m1 = await _mrv(conn, p1, a1, 0.71, "healthy")
            await _evidence(conn, p1, "photo", "/img/s-a67a57a8a1.png", 115.218, -8.793, 5)
            await _evidence(conn, p1, "transect", "/img/s-6278345c5c.png", 115.224, -8.787, 4)
            await _timeseries(conn, p1, m1["mangrove"], 5)
            serials = []
            for vintage in (2024, 2025):
                issuable = round(m1["tco2e"] * 0.85, 2)
                serial = f"BL-{vintage}-{secrets.token_hex(4).upper()}"
                batch = await conn.fetchval(
                    """insert into credit_batches(project_id,vintage_year,tco2e,buffer_pct,
                           issuable_credits,methodology) values($1,$2,$3,15,$4,'Tier-1 Blue Carbon')
                       returning id""", p1, vintage, m1["tco2e"], issuable)
                h = await chain.append(conn, "credit_batch", batch, "issue", community,
                                       {"project": "Mangrove Teluk Benoa", "vintage": vintage,
                                        "serial": serial, "issuable_credits": issuable})
                await conn.execute("update credit_batches set hash=$1 where id=$2", h, batch)
                cid = await conn.fetchval(
                    "insert into credits(batch_id,serial,status,quantity) values($1,$2,'available',$3) returning id",
                    batch, serial, issuable)
                await conn.execute(
                    """insert into listings(batch_id,price_per_tco2e,available_qty,pricing_model)
                       values($1,300000,$2,'fixed')""", batch, issuable)
                serials.append((serial, cid, issuable))

            # buyer buys the 2024 serial → order + certificate + sold
            bs, bcid, bqty = serials[0]
            price = round(bqty * 300000, 2)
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

            # copilot index (keyword content)
            for name, act, area, status, m, iss, sers in [
                ("Mangrove Teluk Benoa", "konservasi", a1, "active", m1, sum(s[2] for s in serials),
                 ", ".join(s[0] for s in serials)),
                ("Restorasi Delta Mahakam", "restorasi", a2, "submitted", m2, 0, ""),
                ("Hutan Bakau Berau", "konservasi", a3, "monitoring", m3, 0, ""),
            ]:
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
        print("  community  budi@demo.bl\n  buyer      corp@demo.bl\n  verifier   audit@demo.bl")
    finally:
        await conn.close()


if __name__ == "__main__":
    asyncio.run(main())
