"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";
import { BASE, api } from "@/lib/api";
import type { Marker } from "@/components/market-map";

/* Phase 6 — satellite vs field comparison. Reads ?pid (verifier picks from
   queue). Map marker at polygon centroid; metrics side-by-side. */

const MarketMap = dynamic(() => import("@/components/market-map").then((m) => m.MarketMap), { ssr: false });

type Sat = {
  mangrove_area_ha: number; ndvi_mean: number; health_class: string;
  tco2e: number; tco2e_low: number; tco2e_high: number; model_version: string; run_at: string;
};
type Field = { type: string; url: string; gps: { coordinates: [number, number] } | null; captured_at: string };
type Compare = {
  name: string; community: string; status: string; activity_type: string | null;
  confidence: string | null; polygon_area_ha: number | null;
  boundary: { coordinates: number[][][] } | null; satellite: Sat | null; field: Field[]; field_count: number;
};
type QItem = { id: string; name: string };

function centroid(b: Compare["boundary"]): [number, number] {
  const ring = b?.coordinates?.[0] ?? [];
  if (!ring.length) return [118, -2];
  const [sx, sy] = ring.reduce(([x, y], p) => [x + p[0], y + p[1]], [0, 0]);
  return [sx / ring.length, sy / ring.length];
}
const num = (n: number | null | undefined, d = 1) => (n == null ? "—" : n.toLocaleString("id-ID", { maximumFractionDigits: d }));
const when = (s: string | null | undefined) => (s ? new Date(s).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "tanpa waktu");
const srcOf = (url: string) => (url.startsWith("/uploads/") ? `${BASE}${url}` : url);

export default function ComparePage() {
  const [pid, setPid] = useState<string | null>(null);
  const [list, setList] = useState<QItem[]>([]);
  const [d, setD] = useState<Compare | null>(null);

  useEffect(() => {
    // read ?pid once on mount (client-only — avoids useSearchParams Suspense boundary)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPid(new URLSearchParams(window.location.search).get("pid"));
    api("/verifier/queue").then(setList).catch(() => {});
  }, []);

  useEffect(() => {
    if (pid) api(`/verifier/projects/${pid}/compare`).then(setD).catch(() => setD(null));
  }, [pid]);

  const markers: Marker[] = d?.boundary
    ? [{ ...(() => { const [lng, lat] = centroid(d.boundary); return { lng, lat }; })(),
        type: d.activity_type === "restorasi" ? "restorasi" : "konservasi", name: d.name }]
    : [];

  return (
    <WorkspaceShell role="verifier">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h2 className="font-headline text-2xl font-semibold text-on-surface">Komparasi Satelit vs Lapangan</h2>
        <select
          value={pid ?? ""}
          onChange={(e) => setPid(e.target.value || null)}
          className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm text-on-surface outline-none focus:border-primary"
        >
          <option value="">Pilih proyek…</option>
          {list.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      {!d && <div className="rounded-xl border border-outline-variant bg-surface p-12 text-center text-on-surface-variant">Pilih proyek dari antrian untuk membandingkan data.</div>}

      {d && (
        <>
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <h3 className="font-headline text-xl text-on-surface">{d.name}</h3>
            <span className="rounded-full border border-outline-variant px-2.5 py-0.5 text-xs text-on-surface-variant">{d.community}</span>
            <span className="rounded-full border border-cyan/20 bg-cyan/10 px-2.5 py-0.5 text-xs capitalize text-cyan">{d.status}</span>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Satellite */}
            <div className="rounded-xl border border-secondary/30 bg-surface-container-high p-6">
              <div className="mb-4 flex items-center gap-2 text-secondary">
                <Icon name="satellite_alt" /> <h4 className="font-headline font-semibold">Data Satelit (MRV)</h4>
              </div>
              {d.satellite ? (
                <div className="space-y-3 text-sm">
                  {[
                    ["Luas mangrove tersegmentasi", `${num(d.satellite.mangrove_area_ha)} ha`],
                    ["Luas polygon klaim", `${num(d.polygon_area_ha)} ha`],
                    ["NDVI rata-rata", num(d.satellite.ndvi_mean, 3)],
                    ["Kelas kesehatan", d.satellite.health_class],
                    ["Serapan (tCO₂e)", num(d.satellite.tco2e, 0)],
                    ["Selang p5–p95", `${num(d.satellite.tco2e_low, 0)} – ${num(d.satellite.tco2e_high, 0)}`],
                    ["Model", d.satellite.model_version],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b border-outline-variant/40 pb-2">
                      <span className="text-on-surface-variant">{k}</span>
                      <span className="font-mono text-on-surface">{v}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-on-surface-variant">Belum ada hasil MRV.</p>
              )}
              <div className="mt-4 h-48 overflow-hidden rounded-lg border border-outline-variant/50">
                <MarketMap markers={markers} />
              </div>
            </div>

            {/* Field */}
            <div className="rounded-xl border border-primary/30 bg-surface-container-high p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-primary">
                  <Icon name="photo_camera" /> <h4 className="font-headline font-semibold">Bukti Lapangan</h4>
                </div>
                <span className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs text-primary">{d.field_count} bukti</span>
              </div>
              {d.field.length ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {d.field.map((f, i) => (
                    <article key={i} className="overflow-hidden rounded-xl border border-outline-variant bg-surface">
                      <div className="aspect-[4/3] bg-surface-container">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={srcOf(f.url)} alt={`Bukti ${f.type}`} className="h-full w-full object-cover" />
                      </div>
                      <div className="space-y-2 p-3 text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 text-xs capitalize text-primary">
                            {(f.type ?? "foto").replaceAll("_", " ")}
                          </span>
                          <span className="text-[11px] text-on-surface-variant">{when(f.captured_at)}</span>
                        </div>
                        <p className="font-mono text-xs text-on-surface-variant">
                          {f.gps ? `${f.gps.coordinates[1].toFixed(5)}, ${f.gps.coordinates[0].toFixed(5)}` : "tanpa GPS"}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-outline-variant p-8 text-center text-sm text-on-surface-variant">
                  Belum ada bukti lapangan (EXIF GPS). Minta komunitas unggah foto ground-truth.
                </div>
              )}
              <div className={`mt-4 flex items-center gap-2 rounded-lg border p-3 text-xs ${d.field_count ? "border-cyan/20 bg-cyan/10 text-cyan" : "border-amber-500/20 bg-amber-500/10 text-amber-300"}`}>
                <Icon name={d.field_count ? "verified" : "info"} className="text-[16px]" />
                {d.field_count
                  ? "Rekonsiliasi: bukti lapangan tersedia untuk validasi silang dengan citra."
                  : "Rekonsiliasi tertunda: tidak ada bukti lapangan untuk validasi silang."}
              </div>
            </div>
          </div>
        </>
      )}
    </WorkspaceShell>
  );
}
