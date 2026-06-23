"""Phase 5 — AI Copilot (RAG over the registry), Groq edition.

Index composes one searchable summary per project into the `embeddings` table
(content only — Groq has no embeddings API, so retrieval is keyword overlap).
Ask retrieves the top matches and answers with a Groq chat model, citing
sources. No key? Extractive answer from the matched chunks keeps it offline-safe.
"""

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from .. import rag
from ..config import settings
from ..db import get_pool
from ..deps import current_user, require_role

router = APIRouter(prefix="/copilot", tags=["copilot"])

_GROQ = "https://api.groq.com/openai/v1/chat/completions"
TOP_K = 5


async def _generate(prompt: str) -> str | None:
    """Groq chat completion. None when no key / failure → caller falls back."""
    if not settings.groq_api_key:
        return None
    try:
        async with httpx.AsyncClient(timeout=30) as cl:
            r = await cl.post(_GROQ,
                headers={"Authorization": f"Bearer {settings.groq_api_key}"},
                json={
                    "model": settings.groq_model,
                    "messages": [
                        {"role": "system", "content": "Anda asisten data BlueLedger. "
                         "Jawab hanya dari konteks yang diberikan, ringkas, Bahasa Indonesia."},
                        {"role": "user", "content": prompt},
                    ],
                    "temperature": 0.2, "max_tokens": 800,
                })
            r.raise_for_status()
            return r.json()["choices"][0]["message"]["content"].strip()
    except Exception:
        return None  # ponytail: degrade to extractive, never 500 the demo


def _project_summary(p: dict) -> str:
    """First line = citation label; rest = facts the model answers from."""
    bits = []
    if p.get("activity_type"):
        bits.append(str(p["activity_type"]))
    if p.get("org"):
        bits.append(f'oleh {p["org"]}')
    if p.get("area_ha") is not None:
        bits.append(f'luas {float(p["area_ha"]):.1f} ha')
    bits.append(f'status {p.get("status", "draft")}')
    if p.get("tco2e") is not None:
        bits.append(f'serapan {float(p["tco2e"]):,.0f} tCO2e'
                    f' (selang {float(p["tco2e_low"] or 0):,.0f}–{float(p["tco2e_high"] or 0):,.0f})')
    if p.get("ndvi_mean") is not None:
        bits.append(f'NDVI {float(p["ndvi_mean"]):.3f}, kesehatan {p.get("health_class") or "—"}')
    if p.get("issued") is not None and float(p["issued"]) > 0:
        bits.append(f'kredit terbit {float(p["issued"]):,.0f} tCO2e')
        if p.get("serials"):
            bits.append(f'serial {p["serials"]}')
    return f'Proyek «{p["name"]}» — ' + ", ".join(bits) + "."


@router.post("/index")
async def index(user: dict = Depends(require_role("community", "verifier", "admin"))):
    pool = await get_pool()
    async with pool.acquire() as c:
        rows = await c.fetch(
            """select p.id, p.name, p.activity_type, p.status, o.name as org, g.area_ha,
                      res.tco2e, res.tco2e_low, res.tco2e_high, res.ndvi_mean, res.health_class,
                      (select sum(b.issuable_credits) from credit_batches b
                         where b.project_id=p.id) as issued,
                      (select string_agg(cr.serial, ', ') from credit_batches b
                         join credits cr on cr.batch_id=b.id where b.project_id=p.id) as serials
               from projects p
               left join organizations o on o.id=p.owner_org_id
               left join project_geometries g on g.project_id=p.id
               left join lateral (
                   select res.* from mrv_runs r
                   join mrv_results res on res.mrv_run_id=r.id
                   where r.project_id=p.id order by r.run_at desc limit 1
               ) res on true""")
        async with c.transaction():
            await c.execute("delete from embeddings where source_type='project'")
            for p in rows:
                await c.execute(
                    "insert into embeddings(source_type,source_id,content) values('project',$1,$2)",
                    p["id"], _project_summary(dict(p)))
    return {"indexed": len(rows), "mode": "keyword"}


class AskIn(BaseModel):
    question: str


@router.post("/ask")
async def ask(body: AskIn, user: dict = Depends(current_user)):
    q = body.question.strip()
    if not q:
        raise HTTPException(400, "empty question")
    pool = await get_pool()
    async with pool.acquire() as c:
        allrows = await c.fetch("select source_type, source_id, content from embeddings")
    ranked = sorted(allrows, key=lambda r: rag.keyword_score(q, r["content"]), reverse=True)
    rows = [r for r in ranked if rag.keyword_score(q, r["content"]) > 0][:TOP_K] or ranked[:TOP_K]
    chunks = [r["content"] for r in rows]

    answer = await _generate(rag.build_prompt(q, chunks))
    grounded = answer is not None
    if not grounded:
        answer = rag.extractive_answer(q, chunks)
    sources = [{"label": rag.label_of(r["content"]), "snippet": r["content"],
                "source_id": str(r["source_id"])} for r in rows]
    return {"answer": answer, "sources": sources, "grounded": grounded,
            "mode": "groq" if grounded else "extractive"}
