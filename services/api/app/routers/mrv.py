import asyncio
import datetime as dt
import io
import json
import uuid

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse

from ..db import get_pool
from ..deps import current_user, require_role
from ..mrv import carbon, satellite, segment

router = APIRouter(prefix="/projects/{pid}/mrv", tags=["mrv"])


async def _load_context(c, pid: uuid.UUID) -> dict:
    """Polygon GeoJSON + polygon area + methodology factors/thresholds."""
    row = await c.fetchrow(
        """select g.area_ha, ST_AsGeoJSON(g.boundary) as boundary, p.name
           from projects p left join project_geometries g on g.project_id=p.id
           where p.id=$1""",
        pid,
    )
    if not row:
        raise HTTPException(404, "project not found")
    if not row["boundary"]:
        raise HTTPException(409, "project has no geometry — draw the area first")
    cfg = await c.fetchrow(
        "select carbon_factors, thresholds from methodology_configs where key='default'"
    )
    return {
        "name": row["name"],
        "area_ha": float(row["area_ha"] or 0),
        "geojson": json.loads(row["boundary"]),
        "factors": json.loads(cfg["carbon_factors"]) if cfg and cfg["carbon_factors"] else None,
        "thresholds": json.loads(cfg["thresholds"]) if cfg and cfg["thresholds"] else None,
    }


def _analyze(geojson: dict, factors, thresholds, date: dt.date) -> dict:
    """Blocking pipeline: fetch -> segment -> carbon. Run via to_thread."""
    scene = satellite.fetch_scene(geojson, date)
    seg = segment.segment(scene["ndvi"], scene["ndwi"], scene["valid"])
    mangrove_ha = round(seg["mangrove_px"] * scene["pixel_area_ha"], 4)
    co2 = carbon.estimate(mangrove_ha, factors)
    return {
        "scene_date": scene["date"],
        "source": scene["source"],
        "mangrove_area_ha": mangrove_ha,
        "ndvi_mean": seg["ndvi_mean"],
        "health_class": segment.health_class(seg["ndvi_mean"], thresholds),
        "method": seg["method"],
        "coverage_pct": round(100 * seg["mangrove_px"] / max(seg["valid_px"], 1), 1),
        **co2,
    }


@router.post("/run")
async def run_mrv(pid: uuid.UUID, user: dict = Depends(require_role("community", "verifier", "admin"))):
    pool = await get_pool()
    async with pool.acquire() as c:
        ctx = await _load_context(c, pid)
        today = dt.date.today()
        res = await asyncio.to_thread(
            _analyze, ctx["geojson"], ctx["factors"], ctx["thresholds"], today
        )
        async with c.transaction():
            run_id = await c.fetchval(
                """insert into mrv_runs(project_id,source,period_start,period_end)
                   values($1,$2,$3,$4) returning id""",
                pid, res["source"], today - dt.timedelta(days=30), today,
            )
            await c.execute(
                """insert into mrv_results(mrv_run_id,mangrove_area_ha,ndvi_mean,health_class,
                       tco2e,tco2e_low,tco2e_high,model_version,metrics)
                   values($1,$2,$3,$4,$5,$6,$7,$8,$9)""",
                run_id, res["mangrove_area_ha"], res["ndvi_mean"], res["health_class"],
                res["tco2e"], res["tco2e_low"], res["tco2e_high"], res["method"],
                json.dumps({"coverage_pct": res["coverage_pct"],
                            "tco2e_per_ha": res["tco2e_per_ha"],
                            "scene_date": res["scene_date"]}),
            )
            await c.execute(
                """insert into mrv_timeseries(project_id,date,area_ha,ndvi_mean)
                   values($1,$2,$3,$4)""",
                pid, today, res["mangrove_area_ha"], res["ndvi_mean"],
            )
            # status: draft -> monitoring once first MRV runs
            await c.execute(
                "update projects set status='monitoring' where id=$1 and status in ('draft','submitted','verified','active')",
                pid,
            )
    return {"run_id": str(run_id), **res}


@router.post("/timeseries")
async def build_timeseries(
    pid: uuid.UUID, months: int = 12, step: int = 3,
    user: dict = Depends(require_role("community", "verifier", "admin")),
):
    """Backfill the time-lapse slider: one scene every `step` months."""
    pool = await get_pool()
    async with pool.acquire() as c:
        ctx = await _load_context(c, pid)
        today = dt.date.today()
        dates = [today - dt.timedelta(days=30 * m) for m in range(0, months + 1, step)]
        points = []
        for d in reversed(dates):
            r = await asyncio.to_thread(
                _analyze, ctx["geojson"], ctx["factors"], ctx["thresholds"], d
            )
            points.append({"date": d.isoformat(), "area_ha": r["mangrove_area_ha"],
                           "ndvi_mean": r["ndvi_mean"], "tco2e": r["tco2e"]})
        async with c.transaction():
            await c.execute("delete from mrv_timeseries where project_id=$1", pid)
            for d, p in zip(reversed(dates), points):
                await c.execute(
                    "insert into mrv_timeseries(project_id,date,area_ha,ndvi_mean) values($1,$2,$3,$4)",
                    pid, d, p["area_ha"], p["ndvi_mean"],
                )
    return {"points": points}


@router.get("")
async def get_mrv(pid: uuid.UUID, user: dict = Depends(current_user)):
    pool = await get_pool()
    async with pool.acquire() as c:
        latest = await c.fetchrow(
            """select r.run_at, r.source, res.*
               from mrv_runs r join mrv_results res on res.mrv_run_id=r.id
               where r.project_id=$1 order by r.run_at desc limit 1""",
            pid,
        )
        ts = await c.fetch(
            "select date,area_ha,ndvi_mean from mrv_timeseries where project_id=$1 order by date",
            pid,
        )
    result = None
    if latest:
        result = dict(latest)
        result["metrics"] = json.loads(result["metrics"]) if result.get("metrics") else {}
        for k in ("id", "mrv_run_id"):
            result[k] = str(result[k])
    return {
        "result": result,
        "timeseries": [dict(r) for r in ts],
    }


@router.get("/report.pdf")
async def mrv_report(pid: uuid.UUID, user: dict = Depends(current_user)):
    pool = await get_pool()
    async with pool.acquire() as c:
        ctx = await _load_context(c, pid)
        latest = await c.fetchrow(
            """select r.run_at, res.* from mrv_runs r join mrv_results res on res.mrv_run_id=r.id
               where r.project_id=$1 order by r.run_at desc limit 1""",
            pid,
        )
    if not latest:
        raise HTTPException(404, "no MRV run yet — run analysis first")
    pdf = await asyncio.to_thread(_build_pdf, ctx, dict(latest), str(pid))
    return StreamingResponse(
        io.BytesIO(pdf), media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="mrv-{pid}.pdf"'},
    )


def _build_pdf(ctx: dict, res: dict, pid: str) -> bytes:
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.units import mm
    from reportlab.pdfgen import canvas

    buf = io.BytesIO()
    cv = canvas.Canvas(buf, pagesize=A4)
    w, h = A4
    y = h - 25 * mm
    cv.setFillColor(colors.HexColor("#0B3B5A"))
    cv.rect(0, h - 18 * mm, w, 18 * mm, fill=1, stroke=0)
    cv.setFillColor(colors.HexColor("#E8B84B"))
    cv.setFont("Helvetica-Bold", 16)
    cv.drawString(20 * mm, h - 12 * mm, "BlueLedger — Laporan MRV")

    cv.setFillColor(colors.black)
    cv.setFont("Helvetica-Bold", 13)
    cv.drawString(20 * mm, y, ctx["name"] or "Proyek")
    y -= 7 * mm
    cv.setFont("Helvetica", 9)
    cv.setFillColor(colors.grey)
    cv.drawString(20 * mm, y, f"Project ID: {pid}   ·   Dibuat: {dt.date.today().isoformat()}")
    y -= 12 * mm

    rows = [
        ("Luas polygon", f"{ctx['area_ha']:.2f} ha"),
        ("Luas mangrove (tersegmentasi)", f"{res['mangrove_area_ha']:.2f} ha"),
        ("NDVI rata-rata", f"{res['ndvi_mean']:.3f}"),
        ("Kelas kesehatan", str(res["health_class"])),
        ("Model segmentasi", str(res["model_version"])),
        ("Serapan karbon (tCO2e)", f"{res['tco2e']:.1f}"),
        ("Selang ketidakpastian (p5–p95)", f"{res['tco2e_low']:.1f} – {res['tco2e_high']:.1f}"),
    ]
    cv.setFont("Helvetica", 11)
    for label, val in rows:
        cv.setFillColor(colors.grey)
        cv.drawString(22 * mm, y, label)
        cv.setFillColor(colors.black)
        cv.drawRightString(w - 22 * mm, y, val)
        cv.setStrokeColor(colors.HexColor("#E5E7EB"))
        cv.line(22 * mm, y - 2 * mm, w - 22 * mm, y - 2 * mm)
        y -= 9 * mm

    cv.setFont("Helvetica-Oblique", 8)
    cv.setFillColor(colors.grey)
    cv.drawString(20 * mm, 18 * mm,
                  "Metodologi Tier-1 blue carbon (konfigurabel). Sumber citra: Sentinel-2 L2A via Planetary Computer.")
    cv.showPage()
    cv.save()
    return buf.getvalue()
