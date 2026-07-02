from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import settings
from .db import close_pool, get_pool
from .routers import auth, community, copilot, credits, market, mrv, notifications, projects, verifier


@asynccontextmanager
async def lifespan(app: FastAPI):
    await get_pool()
    yield
    await close_pool()


app = FastAPI(title="BlueLedger API", version="0.1.0", lifespan=lifespan)
UPLOAD_DIR = Path(__file__).resolve().parents[1] / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    pool = await get_pool()
    async with pool.acquire() as c:
        await c.execute("select 1")
    return {"status": "ok"}


app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(mrv.router)
app.include_router(credits.router)
app.include_router(market.router)
app.include_router(community.router)
app.include_router(copilot.router)
app.include_router(verifier.router)
app.include_router(notifications.router)
