"""In-app notifications.

Verifier review and other workflow actions already insert rows into
`notifications`; this router exposes a small user-scoped read API for the
workspace bell.
"""

import json
import uuid

from fastapi import APIRouter, Depends, HTTPException

from ..db import get_pool
from ..deps import current_user
from .credits import _iso

router = APIRouter(prefix="/notifications", tags=["notifications"])


def _payload(v):
    if not v:
        return {}
    return json.loads(v) if isinstance(v, str) else v


@router.get("")
async def list_notifications(user: dict = Depends(current_user)):
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        rows = await c.fetch(
            """select id, channel, type, payload, read_at, created_at
               from notifications where user_id=$1
               order by created_at desc limit 25""", uid)
        unread = await c.fetchval(
            "select count(*) from notifications where user_id=$1 and read_at is null", uid)
    return {
        "unread": unread,
        "items": [{"id": str(r["id"]), "channel": r["channel"], "type": r["type"],
                   "payload": _payload(r["payload"]), "read_at": _iso(r["read_at"]),
                   "created_at": _iso(r["created_at"])} for r in rows],
    }


@router.post("/{nid}/read")
async def mark_read(nid: uuid.UUID, user: dict = Depends(current_user)):
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        changed = await c.fetchval(
            """update notifications set read_at=now()
               where id=$1 and user_id=$2
               returning id""", nid, uid)
    if not changed:
        raise HTTPException(404, "notification not found")
    return {"ok": True}


@router.post("/read-all")
async def mark_all_read(user: dict = Depends(current_user)):
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        count = await c.fetchval(
            """with changed as (
                   update notifications set read_at=now()
                   where user_id=$1 and read_at is null returning 1
               ) select count(*) from changed""", uid)
    return {"ok": True, "marked": count}
