import uuid

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field

from ..db import get_pool
from ..deps import current_user
from ..security import create_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    role: str = Field(pattern="^(community|buyer|verifier)$")
    display_name: str | None = None


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class TokenOut(BaseModel):
    access_token: str
    role: str


@router.post("/register", response_model=TokenOut)
async def register(body: RegisterIn):
    pool = await get_pool()
    async with pool.acquire() as c:
        if await c.fetchval("select 1 from users where email=$1", body.email):
            raise HTTPException(409, "email already registered")
        uid = await c.fetchval(
            "insert into users(email,password_hash,role) values($1,$2,$3) returning id",
            body.email,
            hash_password(body.password),
            body.role,
        )
        await c.execute(
            "insert into profiles(user_id,display_name) values($1,$2)", uid, body.display_name
        )
    return TokenOut(access_token=create_token(str(uid), body.role), role=body.role)


@router.post("/login", response_model=TokenOut)
async def login(body: LoginIn):
    pool = await get_pool()
    async with pool.acquire() as c:
        row = await c.fetchrow(
            "select id,password_hash,role from users where email=$1", body.email
        )
    if not row or not verify_password(body.password, row["password_hash"]):
        raise HTTPException(401, "invalid credentials")
    return TokenOut(access_token=create_token(str(row["id"]), row["role"]), role=row["role"])


@router.get("/me")
async def me(user: dict = Depends(current_user)):
    pool = await get_pool()
    async with pool.acquire() as c:
        row = await c.fetchrow(
            """select u.id, u.email, u.role, u.locale, p.display_name, p.photo_url
               from users u left join profiles p on p.user_id = u.id
               where u.id = $1""",
            uuid.UUID(user["id"]),
        )
    if not row:
        raise HTTPException(404, "not found")
    return dict(row)
