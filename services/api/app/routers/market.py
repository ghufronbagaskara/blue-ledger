"""Phase 4 — Marketplace & Buyer.

Public listings (issued, available credits), sandbox checkout (toggle
`simulate` for instant-success payment), buyer impact dashboard + purchase
certificates. Checkout marks credits sold under a row lock (anti double-buy),
mints a purchase certificate, and appends a Phase-3 hash-chain 'purchase'
event.
"""

import secrets
import uuid

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from ..db import get_pool
from ..deps import current_user, require_role
from .credits import _append_ledger, _iso, _num

router = APIRouter(tags=["market"])


@router.get("/market/listings")
async def listings():
    pool = await get_pool()
    async with pool.acquire() as c:
        rows = await c.fetch(
            """select cr.serial, l.price_per_tco2e, l.available_qty, b.vintage_year, b.tco2e,
                      p.name project, p.activity_type, p.confidence_level,
                      ST_Y(ST_Centroid(g.boundary)) as lat, ST_X(ST_Centroid(g.boundary)) as lng
               from listings l
               join credit_batches b on b.id=l.batch_id
               join credits cr on cr.batch_id=b.id
               join projects p on p.id=b.project_id
               left join project_geometries g on g.project_id=p.id
               where cr.status='available'
               order by b.issued_at desc""")
    return [{"serial": r["serial"], "project": r["project"], "activity_type": r["activity_type"],
             "confidence": r["confidence_level"], "vintage": r["vintage_year"],
             "price_per_tco2e": _num(r["price_per_tco2e"]), "available_qty": _num(r["available_qty"]),
             "tco2e": _num(r["tco2e"]), "lat": _num(r["lat"]), "lng": _num(r["lng"])} for r in rows]


class CheckoutIn(BaseModel):
    serials: list[str]
    simulate: bool = True


@router.post("/market/checkout")
async def checkout(body: CheckoutIn, user: dict = Depends(require_role("buyer"))):
    if not body.serials:
        raise HTTPException(400, "no items")
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        async with c.transaction():
            order_id = await c.fetchval(
                "insert into orders(buyer_id,status,total) values($1,'pending',0) returning id", uid)
            total = 0.0
            items = []
            for serial in body.serials:
                cr = await c.fetchrow(
                    """select cr.id, cr.quantity, cr.status, l.price_per_tco2e, p.name project,
                              b.vintage_year
                       from credits cr join credit_batches b on b.id=cr.batch_id
                       join projects p on p.id=b.project_id
                       left join listings l on l.batch_id=b.id
                       where cr.serial=$1 for update of cr""", serial)
                if not cr:
                    raise HTTPException(404, f"{serial} not found")
                if cr["status"] != "available":
                    raise HTTPException(409, f"{serial} not available")
                qty = _num(cr["quantity"])
                line = round(qty * (_num(cr["price_per_tco2e"]) or 300000), 2)
                await c.execute(
                    "update credits set status='sold', owner_id=$1 where id=$2", uid, cr["id"])
                await c.execute(
                    "update listings set available_qty=0 where batch_id=(select batch_id from credits where id=$1)",
                    cr["id"])
                await c.execute(
                    "insert into order_items(order_id,credit_id,price) values($1,$2,$3)",
                    order_id, cr["id"], line)
                payload = {"serial": serial, "project": cr["project"], "vintage": cr["vintage_year"],
                           "quantity": qty, "price": line, "buyer": str(uid)}
                h, _ = await _append_ledger(c, "credit", cr["id"], "purchase", uid, payload)
                cert_id = await c.fetchval(
                    """insert into certificates(order_id,credit_id,type,serial,hash)
                       values($1,$2,'purchase',$3,$4) returning id""", order_id, cr["id"], serial, h)
                total += line
                items.append({"serial": serial, "project": cr["project"], "quantity": qty,
                              "price": line, "certificate_id": str(cert_id), "hash": h})
            status = "paid" if body.simulate else "pending"
            ref = f"SIM-{secrets.token_hex(5).upper()}" if body.simulate else None
            await c.execute("update orders set total=$1, status=$2, payment_ref=$3 where id=$4",
                            total, status, ref, order_id)
    return {"order_id": str(order_id), "status": status, "total": total,
            "payment_ref": ref, "items": items}


@router.get("/buyer/impact")
async def buyer_impact(user: dict = Depends(require_role("buyer"))):
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        agg = await c.fetchrow(
            """select coalesce(sum(cr.quantity),0) as tco2e,
                      count(distinct b.project_id) as projects
               from credits cr join credit_batches b on b.id=cr.batch_id
               where cr.owner_id=$1 and cr.status in ('sold','retired')""", uid)
        value = await c.fetchval(
            """select coalesce(sum(oi.price),0) from orders o
               join order_items oi on oi.order_id=o.id
               where o.buyer_id=$1 and o.status='paid'""", uid)
        area = await c.fetchval(
            """select coalesce(sum(g.area_ha),0) from project_geometries g
               where g.project_id in (
                 select distinct b.project_id from credits cr
                 join credit_batches b on b.id=cr.batch_id
                 where cr.owner_id=$1 and cr.status in ('sold','retired'))""", uid)
    return {"tco2e_offset": _num(agg["tco2e"]), "projects_supported": agg["projects"],
            "contribution_value": _num(value), "area_ha": round(_num(area), 1)}


@router.get("/buyer/certificates")
async def buyer_certificates(user: dict = Depends(require_role("buyer"))):
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        rows = await c.fetch(
            """select ce.serial, ce.type, ce.hash, ce.created_at, cr.status, cr.quantity,
                      b.vintage_year, p.name project
               from certificates ce
               join credits cr on cr.id=ce.credit_id
               join credit_batches b on b.id=cr.batch_id
               join projects p on p.id=b.project_id
               join orders o on o.id=ce.order_id
               where o.buyer_id=$1 order by ce.created_at desc""", uid)
    return [{"serial": r["serial"], "type": r["type"], "hash": r["hash"], "project": r["project"],
             "status": r["status"], "quantity": _num(r["quantity"]), "vintage": r["vintage_year"],
             "created_at": _iso(r["created_at"])} for r in rows]
