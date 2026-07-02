"""Phase 4 — Marketplace & Buyer.

Public listings (issued, available credits), sandbox checkout (toggle
`simulate` for instant-success payment), buyer impact dashboard + purchase
certificates. Checkout marks credits sold under a row lock (anti double-buy),
mints a purchase certificate, and appends a Phase-3 hash-chain 'purchase'
event.
"""

import secrets
import uuid
import base64
from io import BytesIO

import httpx
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from ..config import settings
from ..db import get_pool
from ..deps import require_role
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
    payment_method: str = "bank_transfer"


def _internal_payment(order_id: uuid.UUID, total: float) -> dict:
    return {
        "gateway": "internal",
        "reference": f"BLPAY-{secrets.token_hex(5).upper()}",
        "status": "pending",
        "amount": total,
        "instructions": {
            "method": "virtual_account",
            "bank": settings.midtrans_bank.upper(),
            "va_number": "8808" + str(order_id).replace("-", "")[:12],
            "expires_in_minutes": 60,
        },
    }


async def _create_payment(order_id: uuid.UUID, total: float, email: str) -> dict:
    if settings.payment_gateway != "midtrans" or not settings.midtrans_server_key:
        return _internal_payment(order_id, total)
    base = "https://api.sandbox.midtrans.com" if settings.payment_environment == "sandbox" else "https://api.midtrans.com"
    auth = base64.b64encode(f"{settings.midtrans_server_key}:".encode()).decode()
    payload = {
        "payment_type": "bank_transfer",
        "transaction_details": {"order_id": str(order_id), "gross_amount": int(round(total))},
        "customer_details": {"email": email},
        "bank_transfer": {"bank": settings.midtrans_bank},
    }
    try:
        async with httpx.AsyncClient(timeout=20) as cl:
            r = await cl.post(
                f"{base}/v2/charge",
                headers={"Authorization": f"Basic {auth}", "Content-Type": "application/json"},
                json=payload,
            )
            r.raise_for_status()
            data = r.json()
            va = (data.get("va_numbers") or [{}])[0]
            return {
                "gateway": "midtrans",
                "reference": data.get("transaction_id") or str(order_id),
                "status": data.get("transaction_status", "pending"),
                "amount": total,
                "instructions": {
                    "method": data.get("payment_type", "bank_transfer"),
                    "bank": va.get("bank", settings.midtrans_bank).upper(),
                    "va_number": va.get("va_number"),
                    "raw_status": data.get("status_message"),
                },
            }
    except Exception:
        # Demo must not dead-end when gateway credentials/network are unavailable.
        return _internal_payment(order_id, total)


async def _finalize_paid(c, order_id: uuid.UUID, buyer_id: uuid.UUID) -> list[dict]:
    rows = await c.fetch(
        """select cr.id, cr.serial, cr.quantity, cr.status, oi.price, p.name project,
                  b.vintage_year
           from order_items oi
           join credits cr on cr.id=oi.credit_id
           join credit_batches b on b.id=cr.batch_id
           join projects p on p.id=b.project_id
           where oi.order_id=$1 for update of cr""", order_id)
    items = []
    for cr in rows:
        if cr["status"] not in ("available", "reserved"):
            continue
        qty = _num(cr["quantity"])
        await c.execute("update credits set status='sold', owner_id=$1 where id=$2", buyer_id, cr["id"])
        await c.execute(
            "update listings set available_qty=0 where batch_id=(select batch_id from credits where id=$1)",
            cr["id"])
        payload = {"serial": cr["serial"], "project": cr["project"], "vintage": cr["vintage_year"],
                   "quantity": qty, "price": _num(cr["price"]), "buyer": str(buyer_id)}
        h, _ = await _append_ledger(c, "credit", cr["id"], "purchase", buyer_id, payload)
        cert_id = await c.fetchval(
            """insert into certificates(order_id,credit_id,type,serial,hash)
               values($1,$2,'purchase',$3,$4) returning id""", order_id, cr["id"], cr["serial"], h)
        items.append({"serial": cr["serial"], "project": cr["project"], "quantity": qty,
                      "price": _num(cr["price"]), "certificate_id": str(cert_id), "hash": h})
    return items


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
                await c.execute("update credits set status='reserved', owner_id=$1 where id=$2", uid, cr["id"])
                await c.execute("update listings set available_qty=0 where batch_id=(select batch_id from credits where id=$1)", cr["id"])
                await c.execute(
                    "insert into order_items(order_id,credit_id,price) values($1,$2,$3)",
                    order_id, cr["id"], line)
                total += line
                items.append({"serial": serial, "project": cr["project"], "quantity": qty,
                              "price": line})
            if body.simulate:
                status = "paid"
                ref = f"SIM-{secrets.token_hex(5).upper()}"
                items = await _finalize_paid(c, order_id, uid)
                payment = {"gateway": "internal", "reference": ref, "status": "paid",
                           "amount": total, "instructions": {"method": "simulated_paid"}}
            else:
                status = "pending"
                ref = None
                payment = None
            await c.execute("update orders set total=$1, status=$2, payment_ref=$3 where id=$4",
                            total, status, ref, order_id)
    if not body.simulate:
        async with pool.acquire() as c:
            email = await c.fetchval("select email from users where id=$1", uid)
        payment = await _create_payment(order_id, total, email or str(uid))
        ref = payment["reference"]
        async with pool.acquire() as c:
            await c.execute("update orders set payment_ref=$1 where id=$2", ref, order_id)
    return {"order_id": str(order_id), "status": status, "total": total,
            "payment_ref": ref, "payment": payment, "items": items}


@router.post("/market/orders/{order_id}/confirm")
async def confirm_order(order_id: uuid.UUID, user: dict = Depends(require_role("buyer"))):
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        async with c.transaction():
            order = await c.fetchrow("select status from orders where id=$1 and buyer_id=$2 for update", order_id, uid)
            if not order:
                raise HTTPException(404, "order not found")
            if order["status"] != "pending":
                raise HTTPException(409, f"order is {order['status']}")
            items = await _finalize_paid(c, order_id, uid)
            await c.execute("update orders set status='paid' where id=$1", order_id)
    return {"order_id": str(order_id), "status": "paid", "items": items}


@router.post("/market/orders/{order_id}/cancel")
async def cancel_order(order_id: uuid.UUID, user: dict = Depends(require_role("buyer"))):
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        async with c.transaction():
            order = await c.fetchrow("select status from orders where id=$1 and buyer_id=$2 for update", order_id, uid)
            if not order:
                raise HTTPException(404, "order not found")
            if order["status"] != "pending":
                raise HTTPException(409, f"order is {order['status']}")
            rows = await c.fetch(
                """select cr.id, cr.quantity from order_items oi
                   join credits cr on cr.id=oi.credit_id
                   where oi.order_id=$1 for update of cr""", order_id)
            for cr in rows:
                await c.execute("update credits set status='available', owner_id=null where id=$1", cr["id"])
                await c.execute(
                    "update listings set available_qty=$1 where batch_id=(select batch_id from credits where id=$2)",
                    cr["quantity"], cr["id"])
            await c.execute("update orders set status='cancelled' where id=$1", order_id)
    return {"order_id": str(order_id), "status": "cancelled"}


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


@router.get("/buyer/orders")
async def buyer_orders(user: dict = Depends(require_role("buyer"))):
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        rows = await c.fetch(
            """select o.id, o.total, o.status, o.payment_ref, o.created_at,
                      count(oi.id) as items,
                      string_agg(distinct p.name, ', ' order by p.name) as projects
               from orders o
               left join order_items oi on oi.order_id=o.id
               left join credits cr on cr.id=oi.credit_id
               left join credit_batches b on b.id=cr.batch_id
               left join projects p on p.id=b.project_id
               where o.buyer_id=$1
               group by o.id
               order by o.created_at desc
               limit 20""", uid)
    return [{"id": str(r["id"]), "total": _num(r["total"]), "status": r["status"],
             "payment_ref": r["payment_ref"], "items": int(r["items"] or 0),
             "projects": r["projects"] or "—", "created_at": _iso(r["created_at"])}
            for r in rows]


@router.get("/buyer/esg/report.pdf")
async def buyer_esg_pdf(user: dict = Depends(require_role("buyer"))):
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        buyer_name = await c.fetchval(
            """select coalesce(p.display_name,u.email) from users u
               left join profiles p on p.user_id=u.id where u.id=$1""", uid)
        impact = await c.fetchrow(
            """select coalesce(sum(cr.quantity),0) as tco2e,
                      count(distinct b.project_id) as projects
               from credits cr join credit_batches b on b.id=cr.batch_id
               where cr.owner_id=$1 and cr.status in ('sold','retired')""", uid)
        rows = await c.fetch(
            """select ce.serial, ce.created_at, cr.quantity, b.vintage_year, p.name project
               from certificates ce
               join credits cr on cr.id=ce.credit_id
               join credit_batches b on b.id=cr.batch_id
               join projects p on p.id=b.project_id
               join orders o on o.id=ce.order_id
               where o.buyer_id=$1 order by ce.created_at desc""", uid)
    if not rows:
        raise HTTPException(404, "no certificates to report")

    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.units import mm
    from reportlab.pdfgen import canvas

    buf = BytesIO()
    cv = canvas.Canvas(buf, pagesize=A4)
    w, h = A4
    y = h - 22 * mm
    cv.setFillColor(colors.HexColor("#020617"))
    cv.rect(0, 0, w, h, fill=True, stroke=False)
    cv.setFillColor(colors.HexColor("#d4af37"))
    cv.setFont("Helvetica-Bold", 20)
    cv.drawString(20 * mm, y, "BlueLedger ESG Impact Report")
    y -= 10 * mm
    cv.setFillColor(colors.white)
    cv.setFont("Helvetica", 10)
    cv.drawString(20 * mm, y, f"Buyer: {buyer_name or user['email']}  |  Generated from verified certificates")
    y -= 16 * mm

    total = _num(impact["tco2e"])
    cv.setFillColor(colors.HexColor("#0b1120"))
    cv.roundRect(18 * mm, y - 32 * mm, w - 36 * mm, 34 * mm, 4 * mm, fill=True, stroke=False)
    cv.setFillColor(colors.HexColor("#38bdf8"))
    cv.setFont("Helvetica-Bold", 26)
    cv.drawString(24 * mm, y - 14 * mm, f"{total:,.0f} tCO2e")
    cv.setFillColor(colors.white)
    cv.setFont("Helvetica", 11)
    cv.drawString(24 * mm, y - 24 * mm, f"Projects supported: {impact['projects']}  |  Certificates: {len(rows)}")
    y -= 46 * mm

    cv.setFillColor(colors.HexColor("#d4af37"))
    cv.setFont("Helvetica-Bold", 12)
    cv.drawString(20 * mm, y, "Certificate Ledger")
    y -= 8 * mm
    cv.setFont("Helvetica", 8)
    cv.setFillColor(colors.HexColor("#94a3b8"))
    cv.drawString(20 * mm, y, "Project")
    cv.drawString(90 * mm, y, "Serial")
    cv.drawString(145 * mm, y, "Vintage")
    cv.drawRightString(190 * mm, y, "tCO2e")
    y -= 5 * mm
    cv.setStrokeColor(colors.HexColor("#2a3542"))
    cv.line(20 * mm, y, 190 * mm, y)
    y -= 6 * mm
    cv.setFillColor(colors.white)
    for r in rows[:18]:
        if y < 25 * mm:
            cv.showPage()
            y = h - 24 * mm
            cv.setFillColor(colors.white)
            cv.setFont("Helvetica", 8)
        cv.drawString(20 * mm, y, str(r["project"])[:38])
        cv.drawString(90 * mm, y, str(r["serial"])[:28])
        cv.drawString(145 * mm, y, str(r["vintage_year"]))
        cv.drawRightString(190 * mm, y, f"{_num(r['quantity']):,.0f}")
        y -= 7 * mm
    cv.setFillColor(colors.HexColor("#94a3b8"))
    cv.setFont("Helvetica", 8)
    cv.drawString(20 * mm, 14 * mm, "Verified by BlueLedger hash-chain registry. Sandbox payment data for demo use.")
    cv.save()
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="blueledger-esg-report.pdf"'},
    )
