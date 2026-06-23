"use client";

import { useCallback, useEffect, useState } from "react";
import { api, getToken } from "@/lib/api";
import { WorkspaceShell } from "@/components/workspace-shell";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type Project = { id: string; name: string; area_ha: number | null };
type TsPoint = { date: string; area_ha: number; ndvi_mean: number };
type Mrv = {
  result: {
    mangrove_area_ha: number;
    ndvi_mean: number;
    health_class: string;
    tco2e: number;
    tco2e_low: number;
    tco2e_high: number;
    model_version: string;
    metrics: { coverage_pct?: number; tco2e_per_ha?: number; scene_date?: string };
  } | null;
  timeseries: TsPoint[];
};

type CreditRow = {
  serial: string; status: string; issuable_credits: number; vintage: number;
  tco2e: number; buffer_pct: number; hash: string;
};

const HEALTH: Record<string, string> = {
  healthy: "text-emerald-400",
  moderate: "text-gold",
  degraded: "text-red-400",
};

function Sparkline({ points, pick }: { points: TsPoint[]; pick: number }) {
  if (points.length < 2) return null;
  const vals = points.map((p) => p.area_ha);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const coord = (v: number, i: number) => {
    const x = (i / (points.length - 1)) * 100;
    const y = 100 - ((v - min) / span) * 100;
    return [x, y] as const;
  };
  const path = vals.map((v, i) => coord(v, i).join(",")).join(" ");
  const [px, py] = coord(vals[pick], pick);
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-28 w-full">
      <polyline points={path} fill="none" stroke="#34D2C8" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      <circle cx={px} cy={py} r={2.5} fill="#E8B84B" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default function MrvStudio() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [pid, setPid] = useState<string>("");
  const [mrv, setMrv] = useState<Mrv | null>(null);
  const [frame, setFrame] = useState(0);
  const [busy, setBusy] = useState<string>("");
  const [err, setErr] = useState("");
  const [credits, setCredits] = useState<CreditRow[]>([]);

  useEffect(() => {
    api("/projects").then(setProjects).catch((e) => setErr(e.message));
  }, []);

  const loadMrv = useCallback(async (id: string) => {
    const m: Mrv = await api(`/projects/${id}/mrv`);
    setMrv(m);
    setFrame(Math.max(0, m.timeseries.length - 1));
    setCredits(await api(`/projects/${id}/credits`).catch(() => []));
  }, []);

  async function issue() {
    setBusy("issue");
    setErr("");
    try {
      await api(`/projects/${pid}/credits/issue`, { method: "POST", body: "{}" });
      await loadMrv(pid);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal menerbitkan kredit");
    } finally {
      setBusy("");
    }
  }

  useEffect(() => {
    if (pid) loadMrv(pid).catch((e) => setErr(e.message));
  }, [pid, loadMrv]);

  async function action(kind: "run" | "timeseries") {
    setBusy(kind);
    setErr("");
    try {
      await api(`/projects/${pid}/mrv/${kind}`, { method: "POST" });
      await loadMrv(pid);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal");
    } finally {
      setBusy("");
    }
  }

  async function downloadPdf() {
    setBusy("pdf");
    try {
      const res = await fetch(`${BASE}/projects/${pid}/mrv/report.pdf`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) throw new Error("Belum ada hasil MRV");
      const url = URL.createObjectURL(await res.blob());
      window.open(url, "_blank");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal unduh");
    } finally {
      setBusy("");
    }
  }

  const r = mrv?.result;
  const ts = mrv?.timeseries ?? [];
  const cur = ts[frame];

  return (
    <WorkspaceShell role="community">
      <h1 className="font-display text-2xl font-bold">MRV Studio</h1>
      <p className="mt-1 text-muted">
        Sentinel-2 → NDVI → segmentasi mangrove → serapan karbon (tCO₂e).
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <select
          value={pid}
          onChange={(e) => setPid(e.target.value)}
          className="rounded-xl border border-border bg-surface-2 px-4 py-2.5 outline-none focus:border-cyan"
        >
          <option value="">Pilih proyek…</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} {p.area_ha ? `(${p.area_ha.toFixed(1)} ha)` : ""}
            </option>
          ))}
        </select>
        <button
          disabled={!pid || !!busy}
          onClick={() => action("run")}
          className="rounded-xl bg-gold px-4 py-2.5 font-medium text-bg hover:bg-gold-600 disabled:opacity-50"
        >
          {busy === "run" ? "Menganalisis…" : "Jalankan Analisis"}
        </button>
        <button
          disabled={!pid || !!busy}
          onClick={() => action("timeseries")}
          className="rounded-xl border border-border px-4 py-2.5 text-muted hover:bg-surface-2 disabled:opacity-50"
        >
          {busy === "timeseries" ? "Membangun…" : "Bangun Time-series"}
        </button>
        <button
          disabled={!pid || !r || !!busy}
          onClick={downloadPdf}
          className="rounded-xl border border-border px-4 py-2.5 text-muted hover:bg-surface-2 disabled:opacity-50"
        >
          Unduh Laporan PDF
        </button>
        {credits.length === 0 && (
          <button
            disabled={!pid || !r || !!busy}
            onClick={issue}
            className="rounded-xl bg-cyan px-4 py-2.5 font-medium text-bg hover:opacity-90 disabled:opacity-50"
          >
            {busy === "issue" ? "Menerbitkan…" : "Terbit Kredit"}
          </button>
        )}
      </div>

      {err && <p className="mt-4 text-sm text-red-400">{err}</p>}

      {!r && pid && !busy && (
        <div className="mt-8 rounded-xl border border-border bg-surface p-8 text-center text-muted">
          Belum ada hasil MRV — klik “Jalankan Analisis”.
        </div>
      )}

      {r && (
        <>
          <div className="mt-8 grid gap-4 md:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface p-5 md:col-span-2">
              <div className="text-sm text-muted">Serapan karbon</div>
              <div className="mt-1 font-display text-4xl font-bold text-gold">
                {r.tco2e.toLocaleString("id-ID")}{" "}
                <span className="text-lg text-muted">tCO₂e</span>
              </div>
              <div className="mt-1 text-sm text-muted">
                selang p5–p95: {r.tco2e_low.toLocaleString("id-ID")} –{" "}
                {r.tco2e_high.toLocaleString("id-ID")}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="text-sm text-muted">Luas mangrove</div>
              <div className="mt-1 font-display text-2xl font-bold">
                {r.mangrove_area_ha.toFixed(1)} ha
              </div>
              <div className="mt-1 text-xs text-muted">
                cakupan {r.metrics.coverage_pct ?? "—"}%
              </div>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="text-sm text-muted">NDVI · kesehatan</div>
              <div className="mt-1 font-display text-2xl font-bold">
                {r.ndvi_mean.toFixed(3)}
              </div>
              <div className={`mt-1 text-xs capitalize ${HEALTH[r.health_class] ?? "text-muted"}`}>
                {r.health_class}
              </div>
            </div>
          </div>

          <div className="mt-3 text-xs text-muted">
            Model: <span className="text-cyan">{r.model_version}</span> · Citra:{" "}
            {r.metrics.scene_date ?? "—"} · {r.metrics.tco2e_per_ha ?? "—"} tCO₂e/ha
          </div>

          {ts.length >= 2 && (
            <div className="mt-8 rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between">
                <div className="font-medium">Time-lapse luas mangrove</div>
                {cur && (
                  <div className="text-sm text-muted">
                    {cur.date} · <span className="text-gold">{cur.area_ha.toFixed(1)} ha</span> ·
                    NDVI {cur.ndvi_mean.toFixed(3)}
                  </div>
                )}
              </div>
              <Sparkline points={ts} pick={frame} />
              <input
                type="range"
                min={0}
                max={ts.length - 1}
                value={frame}
                onChange={(e) => setFrame(Number(e.target.value))}
                className="mt-2 w-full accent-gold"
              />
            </div>
          )}

          {credits.length > 0 && (
            <div className="mt-8 rounded-xl border border-border bg-surface p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="font-medium">Kredit Terbit (Registry)</div>
                <a href="/explorer" target="_blank" className="text-sm text-cyan hover:underline">
                  Lihat di Explorer →
                </a>
              </div>
              <div className="space-y-3">
                {credits.map((cr) => (
                  <div key={cr.serial} className="rounded-lg border border-border bg-surface-2 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-cyan">{cr.serial}</span>
                      <span className="rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 text-xs text-gold">
                        {cr.status} · vintage {cr.vintage}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-3 text-sm">
                      <div>
                        <div className="text-xs text-muted">Kredit terbit</div>
                        <div className="font-display font-bold text-gold">
                          {cr.issuable_credits.toLocaleString("id-ID")}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-muted">tCO₂e kotor</div>
                        <div className="font-medium">{cr.tco2e.toLocaleString("id-ID")}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted">Buffer</div>
                        <div className="font-medium">{cr.buffer_pct}%</div>
                      </div>
                    </div>
                    <div className="mt-2 break-all font-mono text-[10px] text-muted">
                      SHA-256: {cr.hash}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </WorkspaceShell>
  );
}
