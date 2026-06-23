"""Phase 5 — Community empowerment: payout ledger + gamification.

Wallet earnings are real (buyer purchases of this org's credits); payouts are a
sandbox (simulate=true settles instantly). Missions/leaderboard are computed
from real project + credit data, not stored progress — cheap and always honest.
"""

import uuid

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from ..db import get_pool
from ..deps import require_role
from .credits import _iso, _num
from .projects import _get_or_create_org

router = APIRouter(prefix="/community", tags=["community"])

LEVELS = [("Bronze", 0), ("Silver", 2500), ("Gold", 10000), ("Platinum", 50000)]


def _level(points: float):
    name, floor = LEVELS[0]
    nxt = None
    for i, (n, f) in enumerate(LEVELS):
        if points >= f:
            name, floor = n, f
            nxt = LEVELS[i + 1] if i + 1 < len(LEVELS) else None
    return name, floor, nxt


async def _earnings(c, org: uuid.UUID) -> float:
    return _num(await c.fetchval(
        """select coalesce(sum(oi.price),0) from order_items oi
           join orders o on o.id=oi.order_id and o.status='paid'
           join credits cr on cr.id=oi.credit_id
           join credit_batches b on b.id=cr.batch_id
           join projects p on p.id=b.project_id
           where p.owner_org_id=$1""", org))


# ── Wallet / payout ──────────────────────────────────────────────────────────
@router.get("/wallet")
async def wallet(user: dict = Depends(require_role("community"))):
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        org = await _get_or_create_org(c, uid)
        earned = await _earnings(c, org)
        pend = _num(await c.fetchval(
            "select coalesce(sum(amount),0) from payouts where org_id=$1 and status='pending'", org))
        paid = _num(await c.fetchval(
            "select coalesce(sum(amount),0) from payouts where org_id=$1 and status='paid'", org))
        sales = await c.fetch(
            """select p.name, oi.price, o.created_at from order_items oi
               join orders o on o.id=oi.order_id and o.status='paid'
               join credits cr on cr.id=oi.credit_id
               join credit_batches b on b.id=cr.batch_id
               join projects p on p.id=b.project_id
               where p.owner_org_id=$1 order by o.created_at desc limit 20""", org)
        pos = await c.fetch(
            "select amount, status, method, requested_at from payouts where org_id=$1 order by requested_at desc",
            org)
    txns = [{"kind": "sale", "desc": f'Penjualan kredit · {r["name"]}', "amount": _num(r["price"]),
             "status": "Berhasil", "date": _iso(r["created_at"])} for r in sales]
    txns += [{"kind": "payout", "desc": f'Penarikan · {r["method"] or "bank"}', "amount": -_num(r["amount"]),
              "status": {"paid": "Berhasil", "pending": "Diproses"}.get(r["status"], r["status"]),
              "date": _iso(r["requested_at"])} for r in pos]
    txns.sort(key=lambda t: t["date"] or "", reverse=True)
    return {"earned": earned, "pending": pend, "withdrawn": paid,
            "balance": round(earned - pend - paid, 2), "txns": txns}


class PayoutIn(BaseModel):
    amount: float
    method: str = "Bank BCA"
    simulate: bool = True


@router.post("/payout")
async def request_payout(body: PayoutIn, user: dict = Depends(require_role("community"))):
    if body.amount <= 0:
        raise HTTPException(400, "amount must be positive")
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        async with c.transaction():
            org = await _get_or_create_org(c, uid)
            earned = await _earnings(c, org)
            committed = _num(await c.fetchval(
                "select coalesce(sum(amount),0) from payouts where org_id=$1 and status in ('pending','paid')",
                org))
            if body.amount > earned - committed + 1e-6:
                raise HTTPException(409, f"saldo tidak cukup (tersedia Rp {earned - committed:,.0f})")
            status = "paid" if body.simulate else "pending"
            await c.execute(
                "insert into payouts(org_id,amount,status,method) values($1,$2,$3,$4)",
                org, body.amount, status, body.method)
    return {"status": status, "amount": body.amount}


# ── Missions / leaderboard ───────────────────────────────────────────────────
@router.get("/missions")
async def missions(user: dict = Depends(require_role("community"))):
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        org = await _get_or_create_org(c, uid)
        s = await c.fetchrow(
            """select
                 (select count(*) from projects where owner_org_id=$1) as projects,
                 (select count(*) from projects p join project_geometries g on g.project_id=p.id
                    where p.owner_org_id=$1) as mapped,
                 (select count(distinct r.project_id) from mrv_runs r
                    join mrv_results res on res.mrv_run_id=r.id
                    join projects p on p.id=r.project_id where p.owner_org_id=$1) as analyzed,
                 (select count(*) from credit_batches b join projects p on p.id=b.project_id
                    where p.owner_org_id=$1) as batches,
                 (select coalesce(sum(b.issuable_credits),0) from credit_batches b
                    join projects p on p.id=b.project_id where p.owner_org_id=$1) as issued,
                 (select coalesce(sum(g.area_ha),0) from projects p
                    join project_geometries g on g.project_id=p.id where p.owner_org_id=$1) as ha
            """, org)
        board = await c.fetch(
            """select o.id, o.name,
                 coalesce((select sum(g.area_ha) from projects p
                    join project_geometries g on g.project_id=p.id where p.owner_org_id=o.id),0) as ha,
                 coalesce((select sum(b.issuable_credits) from credit_batches b
                    join projects p on p.id=b.project_id where p.owner_org_id=o.id),0) as tco2e
               from organizations o where o.type='community'
               order by tco2e desc, ha desc limit 10""")

    issued = _num(s["issued"])
    defs = [
        ("Daftarkan proyek pertama", "forest", s["projects"], 1, 200),
        ("Gambar batas area (PostGIS)", "map", s["mapped"], 1, 200),
        ("Jalankan analisis MRV", "satellite_alt", s["analyzed"], 1, 300),
        ("Terbitkan kredit pertama", "verified", s["batches"], 1, 500),
        ("Capai 1.000 tCO₂e terbit", "co2", min(int(issued), 1000), 1000, 1000),
    ]
    out_missions, points = [], 0.0
    for title, icon, prog, target, reward in defs:
        done = prog >= target
        if done:
            points += reward
        out_missions.append({"title": title, "icon": icon, "progress": int(prog),
                             "target": target, "reward": reward, "done": done,
                             "pct": min(100, round(100 * prog / target))})
    name, floor, nxt = _level(points)
    me = str(org)
    leaderboard = [{"rank": i + 1, "name": r["name"], "ha": round(_num(r["ha"]), 1),
                    "tco2e": _num(r["tco2e"]), "me": str(r["id"]) == me}
                   for i, r in enumerate(board)]
    return {"points": points, "level": name,
            "next_level": (nxt[0] if nxt else None), "next_at": (nxt[1] if nxt else None),
            "level_floor": floor, "ha": round(_num(s["ha"]), 1), "issued": issued,
            "missions": out_missions, "leaderboard": leaderboard}
