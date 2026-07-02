"""Phase 3 — Credits, Ledger (hash-chain), Registry.

Issue credits from a verified MRV result (with a buffer pool), append a
SHA-256 hash-chain event per issuance/retirement, retire credits into
certificates, and expose a public registry + serial verification (QR target).
"""

import datetime as dt
import decimal
import io
import json
import secrets
import uuid

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from .. import ledger
from ..db import get_pool
from ..deps import current_user, require_role

router = APIRouter(tags=["credits"])


def _num(v):
    return float(v) if isinstance(v, decimal.Decimal) else v


def _iso(v):
    return v.isoformat() if isinstance(v, (dt.date, dt.datetime)) else v


async def _append_ledger(c, entity_type: str, entity_id: uuid.UUID, action: str,
                         actor_id: uuid.UUID, payload: dict) -> tuple[str, str | None]:
    """Append one event to the global hash-chain. `seq` (bigserial) fixes order."""
    prev = await c.fetchval("select hash from ledger_events order by seq desc limit 1")
    h = ledger.event_hash(prev, ledger.record(entity_type, entity_id, action, payload))
    await c.execute(
        """insert into ledger_events(entity_type,entity_id,action,actor_id,hash,prev_hash,payload)
           values($1,$2,$3,$4,$5,$6,$7)""",
        entity_type, entity_id, action, actor_id, h, prev, json.dumps(payload),
    )
    return h, prev


# ── Issue ────────────────────────────────────────────────────────────────────
class IssueIn(BaseModel):
    vintage_year: int | None = None
    buffer_pct: float | None = None


@router.post("/projects/{pid}/credits/issue")
async def issue_credits(
    pid: uuid.UUID, body: IssueIn,
    user: dict = Depends(require_role("community", "verifier", "admin")),
):
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        if user["role"] == "community":
            owns = await c.fetchval(
                """select 1 from projects p join organizations o on o.id=p.owner_org_id
                   where p.id=$1 and o.owner_id=$2""", pid, uid)
            if not owns:
                raise HTTPException(404, "project not found")

        res = await c.fetchrow(
            """select res.tco2e, res.model_version from mrv_runs r
               join mrv_results res on res.mrv_run_id=r.id
               where r.project_id=$1 order by r.run_at desc limit 1""", pid)
        if not res or res["tco2e"] is None:
            raise HTTPException(409, "no MRV result — run analysis first")
        proj = await c.fetchrow(
            "select name, methodology, price_per_tco2e from projects where id=$1", pid)
        if not proj:
            raise HTTPException(404, "project not found")
        cfg = await c.fetchrow("select buffer_pct from methodology_configs where key='default'")

        vintage = body.vintage_year or dt.date.today().year
        buffer_pct = body.buffer_pct if body.buffer_pct is not None else _num(cfg["buffer_pct"]) if cfg else 15.0
        tco2e = _num(res["tco2e"])
        issuable = round(tco2e * (1 - buffer_pct / 100), 2)
        serial = f"BL-{vintage}-{secrets.token_hex(4).upper()}"

        async with c.transaction():
            if await c.fetchval(
                "select 1 from credit_batches where project_id=$1 and vintage_year=$2", pid, vintage):
                raise HTTPException(409, f"credits already issued for vintage {vintage}")
            batch_id = await c.fetchval(
                """insert into credit_batches(project_id,vintage_year,tco2e,buffer_pct,
                       issuable_credits,methodology)
                   values($1,$2,$3,$4,$5,$6) returning id""",
                pid, vintage, tco2e, buffer_pct, issuable, proj["methodology"] or "Tier-1 Blue Carbon")
            payload = {"project_id": str(pid), "project": proj["name"], "vintage": vintage,
                       "tco2e": tco2e, "buffer_pct": buffer_pct, "issuable_credits": issuable,
                       "serial": serial, "model": res["model_version"]}
            h, prev = await _append_ledger(c, "credit_batch", batch_id, "issue", uid, payload)
            await c.execute("update credit_batches set hash=$1 where id=$2", h, batch_id)
            await c.execute(
                "insert into credits(batch_id,serial,status,quantity) values($1,$2,'available',$3)",
                batch_id, serial, issuable)
            # auto-list on the marketplace so issued credits are immediately sellable (Phase 4)
            price = _num(proj["price_per_tco2e"]) or 300000
            await c.execute(
                """insert into listings(batch_id,price_per_tco2e,available_qty,pricing_model)
                   values($1,$2,$3,'fixed')""", batch_id, price, issuable)
            await c.execute(
                "update projects set status='active' where id=$1 and status in ('monitoring','verified','submitted')",
                pid)
    return {"batch_id": str(batch_id), "serial": serial, "vintage": vintage, "tco2e": tco2e,
            "buffer_pct": buffer_pct, "issuable_credits": issuable, "hash": h, "prev_hash": prev}


@router.get("/projects/{pid}/credits")
async def project_credits(pid: uuid.UUID, user: dict = Depends(current_user)):
    pool = await get_pool()
    async with pool.acquire() as c:
        rows = await c.fetch(
            """select cr.serial, cr.status, cr.quantity, b.vintage_year, b.tco2e, b.buffer_pct,
                      b.issuable_credits, b.hash, b.issued_at
               from credit_batches b join credits cr on cr.batch_id=b.id
               where b.project_id=$1 order by b.issued_at desc""", pid)
    return [{"serial": r["serial"], "status": r["status"], "quantity": _num(r["quantity"]),
             "vintage": r["vintage_year"], "tco2e": _num(r["tco2e"]), "buffer_pct": _num(r["buffer_pct"]),
             "issuable_credits": _num(r["issuable_credits"]), "hash": r["hash"],
             "issued_at": _iso(r["issued_at"])} for r in rows]


# ── Retire → certificate ─────────────────────────────────────────────────────
@router.post("/credits/{serial}/retire")
async def retire_credit(serial: str, user: dict = Depends(current_user)):
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        cr = await c.fetchrow(
            """select cr.id, cr.status, cr.quantity, b.vintage_year, p.name project
               from credits cr join credit_batches b on b.id=cr.batch_id
               join projects p on p.id=b.project_id where cr.serial=$1""", serial)
        if not cr:
            raise HTTPException(404, "serial not found")
        if cr["status"] == "retired":
            raise HTTPException(409, "already retired")
        async with c.transaction():
            await c.execute(
                """update credits set status='retired', retired_at=now(), retired_by=$1,
                       owner_id=coalesce(owner_id,$1) where id=$2""", uid, cr["id"])
            payload = {"serial": serial, "project": cr["project"], "vintage": cr["vintage_year"],
                       "quantity": _num(cr["quantity"]), "beneficiary": str(uid)}
            h, _ = await _append_ledger(c, "credit", cr["id"], "retire", uid, payload)
            cert_id = await c.fetchval(
                """insert into certificates(credit_id,type,serial,hash)
                   values($1,'retirement',$2,$3) returning id""", cr["id"], serial, h)
    return {"serial": serial, "status": "retired", "certificate_id": str(cert_id), "hash": h}


# ── Public registry + verification ───────────────────────────────────────────
@router.get("/registry")
async def registry(limit: int = 50):
    pool = await get_pool()
    async with pool.acquire() as c:
        rows = await c.fetch(
            """select cr.serial, cr.status, cr.quantity, b.vintage_year, b.tco2e, b.issuable_credits,
                      b.hash, b.issued_at, p.name project, p.activity_type
               from credits cr join credit_batches b on b.id=cr.batch_id
               join projects p on p.id=b.project_id
               order by b.issued_at desc limit $1""", limit)
    return [{"serial": r["serial"], "status": r["status"], "project": r["project"],
             "activity_type": r["activity_type"], "vintage": r["vintage_year"],
             "tco2e": _num(r["tco2e"]), "issuable_credits": _num(r["issuable_credits"]),
             "hash": r["hash"], "issued_at": _iso(r["issued_at"])} for r in rows]


# ── Public project registry (read-only — feeds the public showcase pages) ─────
# Only projects past the gate are publicly listed; draft/submitted stay private.
_PUBLIC_STATUSES = ["verified", "active", "monitoring"]


@router.get("/registry/stats")
async def registry_stats():
    """Headline numbers for the landing + explorer KPI panels."""
    pool = await get_pool()
    async with pool.acquire() as c:
        row = await c.fetchrow(
            """select coalesce(sum(g.area_ha),0) as area_ha,
                      count(distinct p.id) as projects,
                      count(distinct p.owner_org_id) as partners
               from projects p
               left join project_geometries g on g.project_id=p.id
               where p.status = any($1::text[])""", _PUBLIC_STATUSES)
        tco2e = await c.fetchval(
            """select coalesce(sum(cr.quantity),0) from credits cr
               join credit_batches b on b.id=cr.batch_id
               join projects p on p.id=b.project_id
               where p.status = any($1::text[])""", _PUBLIC_STATUSES)
    return {"area_ha": round(_num(row["area_ha"]), 1), "projects": row["projects"],
            "partners": row["partners"], "tco2e": _num(tco2e)}


@router.get("/registry/projects")
async def registry_projects():
    """Public project list — explorer markers/featured + landing showcase."""
    pool = await get_pool()
    async with pool.acquire() as c:
        rows = await c.fetch(
            """select p.id, p.name, p.activity_type, p.status, p.price_per_tco2e,
                      p.confidence_level, g.area_ha,
                      ST_Y(ST_Centroid(g.boundary)) as lat,
                      ST_X(ST_Centroid(g.boundary)) as lng,
                      mr.ndvi_mean, mr.health_class,
                      (select coalesce(sum(cr.quantity),0) from credits cr
                         join credit_batches b on b.id=cr.batch_id
                         where b.project_id=p.id and cr.status='available') as available_tco2e,
                      (select e.url from project_evidences e
                         where e.project_id=p.id order by e.captured_at desc nulls last limit 1) as hero
               from projects p
               left join project_geometries g on g.project_id=p.id
               left join lateral (
                 select res.ndvi_mean, res.health_class
                 from mrv_runs r join mrv_results res on res.mrv_run_id=r.id
                 where r.project_id=p.id order by r.run_at desc limit 1
               ) mr on true
               where p.status = any($1::text[])
               order by available_tco2e desc, p.created_at desc""", _PUBLIC_STATUSES)
    return [{"id": str(r["id"]), "name": r["name"], "activity_type": r["activity_type"],
             "status": r["status"], "confidence": r["confidence_level"],
             "area_ha": _num(r["area_ha"]), "ndvi": _num(r["ndvi_mean"]),
             "health_class": r["health_class"], "available_tco2e": _num(r["available_tco2e"]),
             "price_per_tco2e": _num(r["price_per_tco2e"]),
             "lat": _num(r["lat"]), "lng": _num(r["lng"]), "hero": r["hero"]} for r in rows]


@router.get("/registry/projects/{pid}")
async def registry_project(pid: uuid.UUID):
    """Public project detail — feeds the shareable /project/{id} page."""
    pool = await get_pool()
    async with pool.acquire() as c:
        p = await c.fetchrow(
            """select p.id, p.name, p.description, p.activity_type, p.status, p.methodology,
                      p.confidence_level, p.price_per_tco2e, p.species,
                      g.area_ha, ST_AsGeoJSON(g.boundary) as boundary,
                      ST_Y(ST_Centroid(g.boundary)) as lat, ST_X(ST_Centroid(g.boundary)) as lng,
                      o.name as org
               from projects p
               left join project_geometries g on g.project_id=p.id
               left join organizations o on o.id=p.owner_org_id
               where p.id=$1 and p.status = any($2::text[])""", pid, _PUBLIC_STATUSES)
        if not p:
            raise HTTPException(404, "project not found")
        mr = await c.fetchrow(
            """select res.ndvi_mean, res.health_class, res.mangrove_area_ha,
                      res.tco2e, res.tco2e_low, res.tco2e_high
               from mrv_runs r join mrv_results res on res.mrv_run_id=r.id
               where r.project_id=$1 order by r.run_at desc limit 1""", pid)
        ts = await c.fetch(
            """select date, area_ha, ndvi_mean from mrv_timeseries
               where project_id=$1 order by date""", pid)
        photos = await c.fetch(
            """select url, type, captured_at from project_evidences
               where project_id=$1 order by captured_at desc nulls last limit 12""", pid)
        batch = await c.fetchrow(
            "select vintage_year from credit_batches where project_id=$1 order by issued_at desc limit 1", pid)
        avail = await c.fetchval(
            """select coalesce(sum(cr.quantity),0) from credits cr
               join credit_batches b on b.id=cr.batch_id
               where b.project_id=$1 and cr.status='available'""", pid)
    return {
        "id": str(p["id"]), "name": p["name"], "description": p["description"],
        "activity_type": p["activity_type"], "status": p["status"],
        "methodology": p["methodology"], "confidence": p["confidence_level"],
        "price_per_tco2e": _num(p["price_per_tco2e"]), "species": p["species"], "org": p["org"],
        "area_ha": _num(p["area_ha"]),
        "boundary": json.loads(p["boundary"]) if p["boundary"] else None,
        "lat": _num(p["lat"]), "lng": _num(p["lng"]),
        "ndvi": _num(mr["ndvi_mean"]) if mr else None,
        "health_class": mr["health_class"] if mr else None,
        "mangrove_area_ha": _num(mr["mangrove_area_ha"]) if mr else None,
        "tco2e": _num(mr["tco2e"]) if mr else None,
        "tco2e_low": _num(mr["tco2e_low"]) if mr else None,
        "tco2e_high": _num(mr["tco2e_high"]) if mr else None,
        "available_tco2e": _num(avail),
        "vintage": batch["vintage_year"] if batch else None,
        "timeseries": [{"date": _iso(t["date"]), "area_ha": _num(t["area_ha"]),
                        "ndvi": _num(t["ndvi_mean"])} for t in ts],
        "photos": [{"url": ph["url"], "type": ph["type"], "captured_at": _iso(ph["captured_at"])}
                   for ph in photos],
    }


@router.get("/registry/verify/{serial}")
async def verify_serial(serial: str):
    pool = await get_pool()
    async with pool.acquire() as c:
        r = await c.fetchrow(
            """select cr.serial, cr.status, cr.quantity, cr.retired_at,
                      b.vintage_year, b.tco2e, b.issuable_credits, b.buffer_pct, b.hash, b.issued_at,
                      b.methodology, p.name project, p.activity_type
               from credits cr join credit_batches b on b.id=cr.batch_id
               join projects p on p.id=b.project_id where cr.serial=$1""", serial)
    if not r:
        return {"valid": False, "serial": serial}
    return {"valid": True, "serial": r["serial"], "status": r["status"],
            "project": r["project"], "activity_type": r["activity_type"],
            "vintage": r["vintage_year"], "tco2e": _num(r["tco2e"]),
            "issuable_credits": _num(r["issuable_credits"]), "buffer_pct": _num(r["buffer_pct"]),
            "methodology": r["methodology"], "hash": r["hash"],
            "issued_at": _iso(r["issued_at"]), "retired_at": _iso(r["retired_at"])}


@router.get("/registry/ledger")
async def ledger_events(limit: int = 100):
    pool = await get_pool()
    async with pool.acquire() as c:
        rows = await c.fetch(
            """select seq, entity_type, action, hash, prev_hash, payload, created_at
               from ledger_events order by seq desc limit $1""", limit)
    return [{"seq": r["seq"], "entity_type": r["entity_type"], "action": r["action"],
             "hash": r["hash"], "prev_hash": r["prev_hash"],
             "payload": json.loads(r["payload"]) if r["payload"] else {},
             "created_at": _iso(r["created_at"])} for r in rows]


@router.get("/registry/ledger/verify")
async def ledger_verify():
    pool = await get_pool()
    async with pool.acquire() as c:
        rows = await c.fetch(
            """select seq, entity_type, entity_id, action, payload, hash, prev_hash
               from ledger_events order by seq""")
    events = [{"seq": r["seq"], "entity_type": r["entity_type"], "entity_id": str(r["entity_id"]),
               "action": r["action"], "payload": json.loads(r["payload"]) if r["payload"] else {},
               "hash": r["hash"], "prev_hash": r["prev_hash"]} for r in rows]
    return ledger.verify_chain(events)


@router.get("/credits/{serial}/certificate.pdf")
async def certificate_pdf(serial: str):
    pool = await get_pool()
    async with pool.acquire() as c:
        r = await c.fetchrow(
            """select cr.serial, cr.status, cr.quantity, cr.retired_at, b.vintage_year, b.hash,
                      p.name project from credits cr join credit_batches b on b.id=cr.batch_id
               join projects p on p.id=b.project_id where cr.serial=$1""", serial)
    if not r:
        raise HTTPException(404, "serial not found")
    pdf = _cert_pdf(dict(r))
    return StreamingResponse(io.BytesIO(pdf), media_type="application/pdf",
                             headers={"Content-Disposition": f'inline; filename="cert-{serial}.pdf"'})


def _cert_pdf(r: dict) -> bytes:
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.units import mm
    from reportlab.pdfgen import canvas

    buf = io.BytesIO()
    cv = canvas.Canvas(buf, pagesize=A4)
    w, h = A4
    cv.setFillColor(colors.HexColor("#0B0F14"))
    cv.rect(0, 0, w, h, fill=1, stroke=0)
    cv.setStrokeColor(colors.HexColor("#D4AF37"))
    cv.setLineWidth(1.5)
    cv.rect(15 * mm, 15 * mm, w - 30 * mm, h - 30 * mm, fill=0, stroke=1)

    cv.setFillColor(colors.HexColor("#D4AF37"))
    cv.setFont("Helvetica-Bold", 22)
    cv.drawCentredString(w / 2, h - 45 * mm, "SERTIFIKAT KARBON BIRU")
    cv.setFillColor(colors.HexColor("#9BA8B4"))
    cv.setFont("Helvetica", 11)
    label = "Retirement / Pensiun Kredit" if r["status"] == "retired" else "Penerbitan Kredit"
    cv.drawCentredString(w / 2, h - 54 * mm, label)

    cv.setFillColor(colors.white)
    cv.setFont("Helvetica-Bold", 16)
    cv.drawCentredString(w / 2, h - 80 * mm, str(r["project"]))
    cv.setFont("Helvetica-Bold", 30)
    cv.setFillColor(colors.HexColor("#38BDF8"))
    cv.drawCentredString(w / 2, h - 100 * mm, f"{_num(r['quantity']):,.0f} tCO₂e")

    cv.setFont("Helvetica", 11)
    cv.setFillColor(colors.HexColor("#9BA8B4"))
    rows = [("No. Serial", r["serial"]), ("Vintage", str(r["vintage_year"])),
            ("Status", str(r["status"]).upper()),
            ("Retired", _iso(r["retired_at"]) or "-")]
    y = h - 125 * mm
    for k, v in rows:
        cv.drawString(40 * mm, y, k)
        cv.setFillColor(colors.white)
        cv.drawRightString(w - 40 * mm, y, str(v))
        cv.setFillColor(colors.HexColor("#9BA8B4"))
        y -= 9 * mm

    cv.setFont("Courier", 8)
    cv.setFillColor(colors.HexColor("#38BDF8"))
    cv.drawCentredString(w / 2, 30 * mm, f"SHA-256: {r['hash']}")
    cv.setFont("Helvetica-Oblique", 8)
    cv.setFillColor(colors.HexColor("#9BA8B4"))
    cv.drawCentredString(w / 2, 23 * mm, "Terverifikasi pada hash-chain BlueLedger — scan serial di /explorer")
    cv.showPage()
    cv.save()
    return buf.getvalue()
