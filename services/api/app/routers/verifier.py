"""Phase 6 — Verifier console + methodology admin.

Review queue with a status state-machine (submitted → under_review →
verified/rejected), satellite-vs-field compare, tunable methodology factors
(editing them changes the next MRV run's tCO2e — the DoD), an audit trail, and
a deforestation alert scan over the MRV time-series.
"""

import datetime as dt
import json
import uuid

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from ..db import get_pool
from ..deps import require_role
from ..mrv import carbon
from .credits import _append_ledger, _iso, _num

router = APIRouter(tags=["verifier"])

SLA_HOURS = 48
VERIFIER = require_role("verifier", "admin")

# decision -> (allowed_from, new_status, confidence)
TRANSITIONS = {
    "start_review": (("submitted",), "under_review", None),
    "approve": (("submitted", "under_review", "monitoring"), "verified", "high"),
    "reject": (("submitted", "under_review", "monitoring"), "rejected", None),
    "request_changes": (("submitted", "under_review"), "submitted", None),
}


async def _audit(c, actor: uuid.UUID, action: str, entity: str, meta: dict):
    await c.execute(
        "insert into audit_logs(actor_id,action,entity,meta) values($1,$2,$3,$4)",
        actor, action, entity, json.dumps(meta))


# ── Review queue ─────────────────────────────────────────────────────────────
@router.get("/verifier/queue")
async def queue(user: dict = Depends(VERIFIER)):
    pool = await get_pool()
    async with pool.acquire() as c:
        rows = await c.fetch(
            """select p.id, p.name, p.status, p.confidence_level, p.created_at,
                      o.name as community, g.area_ha,
                      res.tco2e, res.ndvi_mean, res.health_class
               from projects p
               left join organizations o on o.id=p.owner_org_id
               left join project_geometries g on g.project_id=p.id
               left join lateral (
                   select res.* from mrv_runs r join mrv_results res on res.mrv_run_id=r.id
                   where r.project_id=p.id order by r.run_at desc limit 1
               ) res on true
               where p.status in ('submitted','under_review','monitoring')
               order by p.created_at asc""")
    now = dt.datetime.now(dt.timezone.utc)
    out = []
    for r in rows:
        created = r["created_at"]
        hrs_left = SLA_HOURS - (now - created).total_seconds() / 3600 if created else SLA_HOURS
        out.append({
            "id": str(r["id"]), "name": r["name"], "status": r["status"],
            "community": r["community"] or "—", "area_ha": _num(r["area_ha"]),
            "tco2e": _num(r["tco2e"]), "ndvi": _num(r["ndvi_mean"]),
            "health": r["health_class"],
            "confidence": r["confidence_level"] or ("high" if _num(r["ndvi_mean"] or 0) >= 0.6 else "standard"),
            "sla_hours": round(hrs_left, 1), "sla_urgent": hrs_left < 24,
        })
    return out


class ReviewIn(BaseModel):
    decision: str
    note: str | None = None


@router.post("/projects/{pid}/review")
async def review(pid: uuid.UUID, body: ReviewIn, user: dict = Depends(VERIFIER)):
    if body.decision not in TRANSITIONS:
        raise HTTPException(400, f"unknown decision (use {list(TRANSITIONS)})")
    if body.decision in ("reject", "request_changes") and not (body.note or "").strip():
        raise HTTPException(400, "note is required for reject/request_changes")
    allowed, new_status, confidence = TRANSITIONS[body.decision]
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        proj = await c.fetchrow("select name, status, owner_org_id from projects where id=$1", pid)
        if not proj:
            raise HTTPException(404, "project not found")
        if proj["status"] not in allowed:
            raise HTTPException(409, f"cannot {body.decision} from status '{proj['status']}'")
        async with c.transaction():
            if confidence:
                await c.execute("update projects set status=$1, confidence_level=$2 where id=$3",
                                new_status, confidence, pid)
            else:
                await c.execute("update projects set status=$1 where id=$2", new_status, pid)
            meta = {"from": proj["status"], "to": new_status, "decision": body.decision,
                    "note": body.note, "project": proj["name"]}
            await _audit(c, uid, f"review:{body.decision}", "project", meta)
            await _append_ledger(c, "project", pid, f"review:{body.decision}", uid, meta)
            owner = await c.fetchval("select owner_id from organizations where id=$1", proj["owner_org_id"])
            if owner:
                await c.execute(
                    """insert into notifications(user_id,channel,type,payload)
                       values($1,'inapp','review',$2)""",
                    owner, json.dumps({"project": proj["name"], "status": new_status, "note": body.note}))
    return {"status": new_status, "decision": body.decision}


# ── Satellite vs field compare ───────────────────────────────────────────────
@router.get("/verifier/projects/{pid}/compare")
async def compare(pid: uuid.UUID, user: dict = Depends(VERIFIER)):
    pool = await get_pool()
    async with pool.acquire() as c:
        p = await c.fetchrow(
            """select p.name, p.status, p.activity_type, p.confidence_level, o.name as community,
                      g.area_ha, ST_AsGeoJSON(g.boundary) as boundary
               from projects p left join organizations o on o.id=p.owner_org_id
               left join project_geometries g on g.project_id=p.id where p.id=$1""", pid)
        if not p:
            raise HTTPException(404, "project not found")
        mrv = await c.fetchrow(
            """select res.*, r.run_at from mrv_runs r join mrv_results res on res.mrv_run_id=r.id
               where r.project_id=$1 order by r.run_at desc limit 1""", pid)
        evid = await c.fetch(
            """select type, url, ST_AsGeoJSON(gps) as gps, captured_at
               from project_evidences where project_id=$1 order by captured_at desc nulls last""", pid)
    satellite = None
    if mrv:
        m = dict(mrv)
        satellite = {"mangrove_area_ha": _num(m["mangrove_area_ha"]), "ndvi_mean": _num(m["ndvi_mean"]),
                     "health_class": m["health_class"], "tco2e": _num(m["tco2e"]),
                     "tco2e_low": _num(m["tco2e_low"]), "tco2e_high": _num(m["tco2e_high"]),
                     "model_version": m["model_version"], "run_at": _iso(m["run_at"])}
    field = [{"type": e["type"], "url": e["url"],
              "gps": json.loads(e["gps"]) if e["gps"] else None,
              "captured_at": _iso(e["captured_at"])} for e in evid]
    return {"name": p["name"], "community": p["community"], "status": p["status"],
            "activity_type": p["activity_type"], "confidence": p["confidence_level"],
            "polygon_area_ha": _num(p["area_ha"]),
            "boundary": json.loads(p["boundary"]) if p["boundary"] else None,
            "satellite": satellite, "field": field, "field_count": len(field)}


# ── Methodology config (factor → tCO2e) ──────────────────────────────────────
@router.get("/methodology")
async def get_methodology(user: dict = Depends(VERIFIER)):
    pool = await get_pool()
    async with pool.acquire() as c:
        r = await c.fetchrow(
            "select carbon_factors, buffer_pct, thresholds from methodology_configs where key='default'")
    factors = {**carbon.DEFAULT_FACTORS, **(json.loads(r["carbon_factors"]) if r and r["carbon_factors"] else {})}
    return {"carbon_factors": factors, "buffer_pct": _num(r["buffer_pct"]) if r else 15,
            "thresholds": json.loads(r["thresholds"]) if r and r["thresholds"] else {},
            "tco2e_per_ha": round(carbon.carbon_density(factors), 2)}


class MethodologyIn(BaseModel):
    carbon_factors: dict | None = None
    buffer_pct: float | None = None
    thresholds: dict | None = None


@router.put("/methodology")
async def put_methodology(body: MethodologyIn, user: dict = Depends(VERIFIER)):
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        cur = await c.fetchrow(
            "select carbon_factors, buffer_pct, thresholds from methodology_configs where key='default'")
        factors = {**carbon.DEFAULT_FACTORS,
                   **(json.loads(cur["carbon_factors"]) if cur and cur["carbon_factors"] else {})}
        if body.carbon_factors:
            for k, v in body.carbon_factors.items():
                factors[k] = float(v)  # validate numeric — these drive money
        buffer_pct = body.buffer_pct if body.buffer_pct is not None else (_num(cur["buffer_pct"]) if cur else 15)
        if not 0 <= buffer_pct <= 100:
            raise HTTPException(400, "buffer_pct must be 0–100")
        thresholds = body.thresholds if body.thresholds is not None else (
            json.loads(cur["thresholds"]) if cur and cur["thresholds"] else {})
        async with c.transaction():
            await c.execute(
                """update methodology_configs set carbon_factors=$1, buffer_pct=$2, thresholds=$3
                   where key='default'""", json.dumps(factors), buffer_pct, json.dumps(thresholds))
            await _audit(c, uid, "methodology:update", "methodology_config",
                         {"carbon_factors": factors, "buffer_pct": buffer_pct})
    return {"carbon_factors": factors, "buffer_pct": buffer_pct, "thresholds": thresholds,
            "tco2e_per_ha": round(carbon.carbon_density(factors), 2)}


# ── Audit trail ──────────────────────────────────────────────────────────────
@router.get("/verifier/audit")
async def audit(limit: int = 50, user: dict = Depends(VERIFIER)):
    pool = await get_pool()
    async with pool.acquire() as c:
        logs = await c.fetch(
            """select a.action, a.entity, a.meta, a.created_at, coalesce(p.display_name,u.email) as actor
               from audit_logs a left join users u on u.id=a.actor_id
               left join profiles p on p.user_id=a.actor_id
               order by a.created_at desc limit $1""", limit)
        chain = await c.fetch(
            """select seq, entity_type, action, hash, created_at
               from ledger_events order by seq desc limit $1""", limit)
    return {
        "audit": [{"action": r["action"], "entity": r["entity"], "actor": r["actor"],
                   "meta": json.loads(r["meta"]) if r["meta"] else {}, "at": _iso(r["created_at"])}
                  for r in logs],
        "ledger": [{"seq": r["seq"], "entity": r["entity_type"], "action": r["action"],
                    "hash": r["hash"], "at": _iso(r["created_at"])} for r in chain],
    }


# ── Deforestation alerts ─────────────────────────────────────────────────────
@router.get("/verifier/alerts")
async def alerts(user: dict = Depends(VERIFIER)):
    pool = await get_pool()
    async with pool.acquire() as c:
        rows = await c.fetch(
            """select a.id, a.type, a.severity, a.delta, a.detected_at, a.status, p.name project
               from mrv_alerts a join projects p on p.id=a.project_id
               order by a.detected_at desc""")
    return [{"id": str(r["id"]), "project": r["project"], "type": r["type"], "severity": r["severity"],
             "delta": _num(r["delta"]), "status": r["status"], "at": _iso(r["detected_at"])} for r in rows]


@router.post("/verifier/alerts/scan")
async def scan_alerts(user: dict = Depends(VERIFIER)):
    """Flag projects whose mangrove area dropped > threshold from its peak."""
    pool = await get_pool()
    found = 0
    async with pool.acquire() as c:
        cfg = await c.fetchrow("select thresholds from methodology_configs where key='default'")
        thr = (json.loads(cfg["thresholds"]) if cfg and cfg["thresholds"] else {}).get("deforestation_pct", 5)
        projects = await c.fetch("select distinct project_id from mrv_timeseries")
        for pr in projects:
            pts = await c.fetch(
                "select area_ha from mrv_timeseries where project_id=$1 order by date", pr["project_id"])
            areas = [_num(p["area_ha"]) for p in pts if p["area_ha"] is not None]
            if len(areas) < 2:
                continue
            peak = max(areas)
            drop = (peak - areas[-1]) / peak * 100 if peak else 0
            if drop > thr:
                exists = await c.fetchval(
                    "select 1 from mrv_alerts where project_id=$1 and status='open'", pr["project_id"])
                if not exists:
                    await c.execute(
                        """insert into mrv_alerts(project_id,type,severity,delta,status)
                           values($1,'deforestation',$2,$3,'open')""",
                        pr["project_id"], "high" if drop > 2 * thr else "medium", round(drop, 1))
                    found += 1
    return {"scanned": True, "new_alerts": found, "threshold_pct": thr}
