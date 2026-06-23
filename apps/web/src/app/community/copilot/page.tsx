"use client";

import { useRef, useState } from "react";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";
import { api } from "@/lib/api";

/* Phase 5 AI Copilot — RAG over the registry. Answers cite project/serial
   sources; backend degrades to keyword retrieval when no Gemini key. */

type Source = { label: string; snippet: string; source_id: string };
type Msg = {
  role: "user" | "ai";
  text: string;
  sources?: Source[];
  grounded?: boolean;
  mode?: string;
};

const SUGGESTED = [
  "Proyek mana yang paling besar serapan karbonnya?",
  "Berapa total tCO₂e yang sudah diterbitkan?",
  "Proyek restorasi apa saja yang terdaftar?",
  "Jelaskan status MRV proyek mangrove saya.",
];

export default function Copilot() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  async function send(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    setInput("");
    setMsgs((m) => [...m, { role: "user", text: question }]);
    setBusy(true);
    try {
      const r = await api("/copilot/ask", {
        method: "POST",
        body: JSON.stringify({ question }),
      });
      setMsgs((m) => [...m, { role: "ai", text: r.answer, sources: r.sources, grounded: r.grounded, mode: r.mode }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "ai", text: e instanceof Error ? e.message : "Gagal menjawab" }]);
    } finally {
      setBusy(false);
      requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: "smooth" }));
    }
  }

  async function reindex() {
    setNote("Mengindeks data registry…");
    try {
      const r = await api("/copilot/index", { method: "POST" });
      setNote(`✓ ${r.indexed} proyek terindeks (${r.mode === "vector" ? "embeddings Gemini" : "mode kata kunci"}).`);
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Gagal indeks");
    }
  }

  return (
    <WorkspaceShell role="community">
      <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-3xl flex-col">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 font-display text-2xl font-bold">
              <Icon name="auto_awesome" className="text-gold" /> Copilot AI
            </h1>
            <p className="mt-1 text-sm text-muted">
              Tanya apa saja tentang data registry Anda. Jawaban mengutip sumber asli.
            </p>
          </div>
          <button
            onClick={reindex}
            className="shrink-0 rounded-xl border border-border px-3 py-2 text-sm text-muted hover:bg-surface-2"
          >
            <Icon name="sync" className="mr-1 text-[16px]" /> Indeks Ulang
          </button>
        </div>
        {note && <div className="mb-3 rounded-lg border border-cyan/20 bg-cyan/10 px-3 py-2 text-xs text-cyan">{note}</div>}

        {/* Conversation */}
        <div className="flex-1 space-y-4 overflow-y-auto rounded-xl border border-border bg-surface p-4">
          {msgs.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <Icon name="forum" className="text-[40px] text-muted/50" />
              <p className="text-sm text-muted">Mulai dengan salah satu pertanyaan ini:</p>
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTED.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-full border border-border bg-surface-2 px-3 py-1.5 text-xs text-on-surface hover:border-gold"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                  m.role === "user"
                    ? "bg-gold text-bg"
                    : "border border-border bg-surface-2 text-on-surface"
                }`}
              >
                <p className="whitespace-pre-wrap">{m.text}</p>
                {m.role === "ai" && m.sources && m.sources.length > 0 && (
                  <div className="mt-3 border-t border-border pt-2">
                    <div className="mb-1 flex items-center gap-2 text-[10px] uppercase tracking-wider text-muted">
                      Sumber
                      <span className="rounded-full border border-border px-1.5 py-0.5">
                        {m.grounded ? "Groq" : "ekstraktif"} · {m.mode}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {m.sources.map((s, j) => (
                        <span
                          key={j}
                          title={s.snippet}
                          className="cursor-help rounded-md border border-cyan/20 bg-cyan/10 px-2 py-0.5 font-mono text-[10px] text-cyan"
                        >
                          {s.label}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && (
            <div className="flex justify-start">
              <div className="rounded-2xl border border-border bg-surface-2 px-4 py-3 text-sm text-muted">
                <Icon name="more_horiz" className="animate-pulse" /> berpikir…
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="mt-4 flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tulis pertanyaan…"
            className="flex-1 rounded-xl border border-border bg-surface-2 px-4 py-3 outline-none focus:border-gold"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="rounded-xl bg-gold px-5 py-3 font-medium text-bg hover:bg-gold-600 disabled:opacity-50"
          >
            <Icon name="send" />
          </button>
        </form>
        <p className="mt-2 text-center text-[10px] text-muted">
          Jawaban dibatasi pada data registry terindeks · klik “Indeks Ulang” setelah menerbitkan kredit baru.
        </p>
      </div>
    </WorkspaceShell>
  );
}
