"""RAG helpers for the AI Copilot — pure, testable bits kept out of the router.

Retrieval has two modes: vector (Gemini embeddings + pgvector cosine) when a
key is set, else a keyword overlap fallback so the demo answers offline. The
prompt forces grounding: answer only from context, cite project names, refuse
when the context is silent.
"""

from __future__ import annotations

import re

_WORD = re.compile(r"[a-z0-9]+")


def tokens(text: str) -> list[str]:
    return _WORD.findall(text.lower())


def keyword_score(query: str, content: str) -> int:
    """Overlap count of distinct query words present in content. Offline rank."""
    qs = set(tokens(query))
    if not qs:
        return 0
    cs = set(tokens(content))
    return sum(1 for w in qs if w in cs)


def format_vector(values: list[float]) -> str:
    """pgvector text literal — cast `$1::vector` on insert/query (no codec needed)."""
    return "[" + ",".join(repr(float(v)) for v in values) + "]"


def label_of(content: str) -> str:
    """First line is the human-readable source label (see index content builder)."""
    return content.splitlines()[0].strip() if content else "Registry"


def build_prompt(question: str, chunks: list[str]) -> str:
    context = "\n\n".join(f"[{i + 1}] {c}" for i, c in enumerate(chunks)) or "(tidak ada data)"
    return (
        "Anda asisten data BlueLedger (registry karbon biru Indonesia). "
        "Jawab HANYA dari KONTEKS di bawah, dalam Bahasa Indonesia, ringkas. "
        "Sebutkan nama proyek/serial yang Anda rujuk. Jika konteks tidak memuat "
        "jawabannya, katakan datanya belum tersedia — jangan mengarang angka.\n\n"
        f"KONTEKS:\n{context}\n\nPERTANYAAN: {question}\n\nJAWABAN:"
    )


def extractive_answer(question: str, chunks: list[str]) -> str:
    """No-LLM fallback: quote the most relevant chunks back to the user."""
    if not chunks:
        return "Belum ada data registry yang cocok. Terbitkan kredit dulu lalu indeks ulang."
    body = "\n\n".join(f"• {c}" for c in chunks[:3])
    return f"Berdasarkan data registry yang terindeks:\n\n{body}"


def demo() -> None:
    chunks = [
        "Proyek «Mangrove Berau» — restorasi, 45.0 ha, 12000 tCO2e terbit.",
        "Proyek «Gambut Merang» — konservasi, 120.0 ha, 8000 tCO2e terbit.",
    ]
    # keyword retrieval ranks the right chunk first
    scored = sorted(chunks, key=lambda c: keyword_score("berapa luas berau", c), reverse=True)
    assert "Berau" in scored[0], scored
    assert keyword_score("berau", chunks[1]) == 0
    assert format_vector([1.0, 2.5]) == "[1.0,2.5]"
    assert label_of(chunks[0]).startswith("Proyek")
    assert "KONTEKS" in build_prompt("q", chunks)
    assert "Berau" in extractive_answer("q", chunks)
    assert "Belum ada data" in extractive_answer("q", [])
    print("rag.demo OK — retrieval rank + vector fmt + prompt + fallback")


if __name__ == "__main__":
    demo()
