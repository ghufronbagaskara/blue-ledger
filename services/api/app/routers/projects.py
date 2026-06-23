import datetime
import json
import uuid

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ..db import get_pool
from ..deps import current_user, require_role

router = APIRouter(prefix="/projects", tags=["projects"])


class ProjectIn(BaseModel):
    name: str
    description: str | None = None
    activity_type: str | None = Field(default=None, pattern="^(konservasi|restorasi|penanaman)$")
    species: list[str] = []
    start_date: str | None = None  # ISO date


class GeometryIn(BaseModel):
    geometry: dict  # GeoJSON Polygon


async def _get_or_create_org(c, user_id: uuid.UUID) -> uuid.UUID:
    org = await c.fetchval(
        "select id from organizations where owner_id=$1 and type='community' limit 1", user_id
    )
    if org:
        return org
    name = await c.fetchval(
        """select coalesce(p.display_name, u.email) from users u
           left join profiles p on p.user_id=u.id where u.id=$1""",
        user_id,
    )
    return await c.fetchval(
        "insert into organizations(type,name,owner_id) values('community',$1,$2) returning id",
        name or "Komunitas",
        user_id,
    )


async def _assert_owner(c, pid: uuid.UUID, uid: uuid.UUID) -> None:
    owns = await c.fetchval(
        """select 1 from projects p join organizations o on o.id=p.owner_org_id
           where p.id=$1 and o.owner_id=$2""",
        pid,
        uid,
    )
    if not owns:
        raise HTTPException(404, "project not found")


@router.post("")
async def create_project(body: ProjectIn, user: dict = Depends(require_role("community"))):
    uid = uuid.UUID(user["id"])
    start = datetime.date.fromisoformat(body.start_date) if body.start_date else None
    pool = await get_pool()
    async with pool.acquire() as c:
        org = await _get_or_create_org(c, uid)
        row = await c.fetchrow(
            """insert into projects(owner_org_id,name,description,activity_type,species,start_date)
               values($1,$2,$3,$4,$5,$6)
               returning id,name,status,activity_type,created_at""",
            org,
            body.name,
            body.description,
            body.activity_type,
            body.species,
            start,
        )
    return dict(row)


@router.get("")
async def my_projects(user: dict = Depends(require_role("community"))):
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        rows = await c.fetch(
            """select p.id,p.name,p.status,p.activity_type,p.species,p.created_at,g.area_ha
               from projects p
               join organizations o on o.id=p.owner_org_id
               left join project_geometries g on g.project_id=p.id
               where o.owner_id=$1
               order by p.created_at desc""",
            uid,
        )
    return [dict(r) for r in rows]


@router.get("/{pid}")
async def get_project(pid: uuid.UUID, user: dict = Depends(current_user)):
    pool = await get_pool()
    async with pool.acquire() as c:
        row = await c.fetchrow(
            """select p.*, g.area_ha, ST_AsGeoJSON(g.boundary) as boundary
               from projects p left join project_geometries g on g.project_id=p.id
               where p.id=$1""",
            pid,
        )
    if not row:
        raise HTTPException(404, "project not found")
    out = dict(row)
    out["boundary"] = json.loads(out["boundary"]) if out["boundary"] else None
    return out


@router.put("/{pid}/geometry")
async def set_geometry(
    pid: uuid.UUID, body: GeometryIn, user: dict = Depends(require_role("community"))
):
    uid = uuid.UUID(user["id"])
    geo = json.dumps(body.geometry)
    pool = await get_pool()
    async with pool.acquire() as c:
        await _assert_owner(c, pid, uid)
        try:
            area = await c.fetchval(
                """insert into project_geometries(project_id,boundary,area_ha)
                   values($1,
                          ST_SetSRID(ST_GeomFromGeoJSON($2),4326),
                          ST_Area(ST_SetSRID(ST_GeomFromGeoJSON($2),4326)::geography)/10000)
                   on conflict(project_id) do update
                     set boundary=excluded.boundary, area_ha=excluded.area_ha
                   returning area_ha""",
                pid,
                geo,
            )
        except Exception as e:
            raise HTTPException(400, f"invalid geometry: {e}")
    return {"area_ha": round(float(area), 4)}


@router.post("/{pid}/submit")
async def submit_project(pid: uuid.UUID, user: dict = Depends(require_role("community"))):
    uid = uuid.UUID(user["id"])
    pool = await get_pool()
    async with pool.acquire() as c:
        await _assert_owner(c, pid, uid)
        status = await c.fetchval(
            "update projects set status='submitted' where id=$1 and status='draft' returning status",
            pid,
        )
    if not status:
        raise HTTPException(409, "project not in draft")
    return {"status": status}
