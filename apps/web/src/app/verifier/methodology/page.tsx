"use client";

import { useEffect, useState } from "react";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";
import { api } from "@/lib/api";

/* Phase 6 — methodology factor editor. Editing factors changes the next MRV
   run's tCO₂e (engine reads methodology_configs). Preview computed client-side
   with the same formula as services/api/app/mrv/carbon.py. */

type Factors = { agb_t_per_ha: number; bgb_ratio: number; soc_t_per_ha: number; co2_ratio: number };
type Thresholds = { deforestation_pct?: number; health_healthy?: number; health_degraded?: number };
type Methodology = { carbon_factors: Factors; buffer_pct: number; thresholds: Thresholds; tco2e_per_ha: number };

const density = (f: Factors) => (f.agb_t_per_ha + f.agb_t_per_ha * f.bgb_ratio + f.soc_t_per_ha) * f.co2_ratio;

const FACTOR_LABELS: [keyof Factors, string, string, number][] = [
  ["agb_t_per_ha", "Biomassa atas (AGB)", "tC/ha", 1],
  ["bgb_ratio", "Rasio akar:pucuk (BGB)", "×", 0.01],
  ["soc_t_per_ha", "Karbon organik tanah (SOC)", "tC/ha", 1],
  ["co2_ratio", "Konversi C → CO₂", "×", 0.01],
];

export default function MethodologyPage() {
  const [m, setM] = useState<Methodology | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    api("/methodology").then(setM).catch((e) => setMsg(e.message));
  }, []);

  function setFactor(k: keyof Factors, v: number) {
    setM((cur) => (cur ? { ...cur, carbon_factors: { ...cur.carbon_factors, [k]: v } } : cur));
  }

  async function save() {
    if (!m) return;
    setBusy(true);
    setMsg("");
    try {
      const r = await api("/methodology", {
        method: "PUT",
        body: JSON.stringify({ carbon_factors: m.carbon_factors, buffer_pct: m.buffer_pct, thresholds: m.thresholds }),
      });
      setM(r);
      setMsg(`✓ Tersimpan. Densitas baru ${Number(r.tco2e_per_ha).toLocaleString("id-ID")} tCO₂e/ha — jalankan ulang MRV untuk menerapkan.`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Gagal");
    } finally {
      setBusy(false);
    }
  }

  if (!m) return <WorkspaceShell role="verifier"><p className="text-on-surface-variant">{msg || "Memuat…"}</p></WorkspaceShell>;

  const preview = density(m.carbon_factors);

  return (
    <WorkspaceShell role="verifier">
      <div className="mb-8">
        <h2 className="mb-2 font-headline text-2xl font-semibold text-on-surface">Konfigurasi Metodologi</h2>
        <p className="max-w-2xl text-sm text-on-surface-variant">
          Faktor karbon Tier-1 blue carbon. Mengubah faktor mengubah perhitungan tCO₂e pada
          run MRV berikutnya — dampak finansial langsung, pakai dengan hati-hati.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Editor */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-outline-variant bg-surface-container-high p-6">
            <h3 className="mb-4 font-headline font-semibold text-on-surface">Faktor Karbon</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {FACTOR_LABELS.map(([k, label, unit, step]) => (
                <label key={k} className="flex flex-col gap-1">
                  <span className="text-xs text-on-surface-variant">{label} <span className="text-on-surface-variant/60">({unit})</span></span>
                  <input
                    type="number" step={step} value={m.carbon_factors[k]}
                    onChange={(e) => setFactor(k, Number(e.target.value))}
                    className="rounded-lg border border-outline-variant bg-surface px-3 py-2 font-mono text-on-surface outline-none focus:border-primary"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-outline-variant bg-surface-container-high p-6">
            <h3 className="mb-4 font-headline font-semibold text-on-surface">Buffer &amp; Ambang</h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">Buffer pool (%)</span>
                <input type="number" step={1} value={m.buffer_pct}
                  onChange={(e) => setM({ ...m, buffer_pct: Number(e.target.value) })}
                  className="rounded-lg border border-outline-variant bg-surface px-3 py-2 font-mono text-on-surface outline-none focus:border-primary" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">Ambang deforestasi (%)</span>
                <input type="number" step={1} value={m.thresholds.deforestation_pct ?? 5}
                  onChange={(e) => setM({ ...m, thresholds: { ...m.thresholds, deforestation_pct: Number(e.target.value) } })}
                  className="rounded-lg border border-outline-variant bg-surface px-3 py-2 font-mono text-on-surface outline-none focus:border-primary" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">NDVI sehat ≥</span>
                <input type="number" step={0.05} value={m.thresholds.health_healthy ?? 0.6}
                  onChange={(e) => setM({ ...m, thresholds: { ...m.thresholds, health_healthy: Number(e.target.value) } })}
                  className="rounded-lg border border-outline-variant bg-surface px-3 py-2 font-mono text-on-surface outline-none focus:border-primary" />
              </label>
            </div>
          </div>
        </div>

        {/* Live preview */}
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-primary/30 bg-surface-container-high p-6 text-center">
            <p className="text-xs uppercase tracking-wider text-on-surface-variant">Densitas Karbon (preview)</p>
            <div className="mt-2 font-headline text-4xl font-black text-primary">
              {preview.toLocaleString("id-ID", { maximumFractionDigits: 0 })}
            </div>
            <p className="text-sm text-on-surface-variant">tCO₂e / ha</p>
            <p className="mt-3 border-t border-outline-variant pt-3 text-[11px] text-on-surface-variant">
              = (AGB + AGB×BGB + SOC) × CO₂. Setelah buffer {m.buffer_pct}%:{" "}
              <span className="text-cyan">{(preview * (1 - m.buffer_pct / 100)).toLocaleString("id-ID", { maximumFractionDigits: 0 })}</span> kredit/ha
            </p>
          </div>
          <button
            onClick={save}
            disabled={busy}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 font-bold text-on-primary transition-all hover:bg-primary-fixed disabled:opacity-50"
          >
            <Icon name="save" /> {busy ? "Menyimpan…" : "Simpan Metodologi"}
          </button>
          {msg && <p className="rounded-lg border border-cyan/20 bg-cyan/10 px-3 py-2 text-xs text-cyan">{msg}</p>}
        </div>
      </div>
    </WorkspaceShell>
  );
}
