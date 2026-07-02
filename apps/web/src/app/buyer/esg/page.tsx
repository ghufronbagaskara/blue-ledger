"use client";

import { useEffect, useMemo, useState } from "react";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";
import { AreaTrend } from "@/components/charts";
import { ErrorState } from "@/components/states";
import { api, apiBlob } from "@/lib/api";

/* Stitch scr_esg — ESG report builder. Controlled config form drives the A4
   live preview from real /buyer/impact + /buyer/certificates. Export: PDF via
   backend ReportLab endpoint; CSV/Excel via Blob. */

type Impact = { tco2e_offset: number; area_ha: number; contribution_value: number; projects_supported: number };
type Cert = { serial: string; project: string; quantity: number; status: string; created_at: string };

const PERIODS: Record<string, string> = {
  ytd: "1 Januari 2026 - 24 Juni 2026",
  "2025": "1 Januari 2025 - 31 Desember 2025",
  q4: "1 Oktober 2025 - 31 Desember 2025",
};
const FORMATS: { key: "PDF" | "CSV" | "Excel"; icon: string }[] = [
  { key: "PDF", icon: "picture_as_pdf" },
  { key: "CSV", icon: "csv" },
  { key: "Excel", icon: "table_view" },
];

const intf = (n: number) => Math.round(n).toLocaleString("id-ID");
const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
const monthLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { month: "short", year: "2-digit" });
const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
const projectNames = (certs: Cert[]) => Array.from(new Set(certs.map((c) => c.project)));

function Toggle({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-on-surface">{label}</p>
        <p className="mt-0.5 text-xs text-on-surface-variant">{desc}</p>
      </div>
      <label className="relative inline-flex cursor-pointer items-center">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <div className="h-5 w-9 rounded-full bg-outline-variant transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all peer-checked:bg-primary peer-checked:after:translate-x-4" />
      </label>
    </div>
  );
}

export default function EsgReport() {
  const [impact, setImpact] = useState<Impact | null>(null);
  const [certs, setCerts] = useState<Cert[]>([]);
  const [err, setErr] = useState("");
  const [period, setPeriod] = useState("ytd");
  const [format, setFormat] = useState<"PDF" | "CSV" | "Excel">("PDF");
  const [includeCert, setIncludeCert] = useState(true);
  const [showSerial, setShowSerial] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    api("/buyer/impact").then(setImpact).catch(() => {});
    api("/buyer/certificates")
      .then((r: Cert[]) => {
        setCerts(r);
        setSelected(new Set(projectNames(r)));
      })
      .catch((e) => setErr(e instanceof Error ? e.message : "Gagal memuat sertifikat ESG"));
  }, []);

  // Project list (name + summed volume) from real certs.
  const projects = useMemo(() => {
    const byName = new Map<string, number>();
    for (const c of certs) byName.set(c.project, (byName.get(c.project) ?? 0) + c.quantity);
    return [...byName].map(([name, vol]) => ({ name, vol }));
  }, [certs]);

  const retirements = useMemo(
    () => certs.filter((c) => selected.has(c.project)).sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [certs, selected],
  );

  const totalOffset = impact?.tco2e_offset || retirements.reduce((s, c) => s + c.quantity, 0);

  const chart = useMemo(() => {
    const src = [...retirements].sort((a, b) => a.created_at.localeCompare(b.created_at));
    if (!src.length) return [];
    let cum = 0;
    return src.map((c) => { cum += c.quantity; return { label: monthLabel(c.created_at), value: Math.round(cum) }; });
  }, [retirements]);

  function toggleProject(name: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name); else next.add(name);
      return next;
    });
  }

  async function exportReport() {
    if (!retirements.length) return;
    if (format === "PDF") {
      const blob = await apiBlob("/buyer/esg/report.pdf");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "blueledger-esg-report.pdf";
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    const header = ["Proyek", "Tanggal", "Volume (tCO₂e)", ...(showSerial ? ["Serial"] : [])];
    const lines = [header.map(csvCell).join(",")];
    for (const r of retirements) {
      lines.push([r.project, fmtDate(r.created_at), r.quantity, ...(showSerial ? [r.serial] : [])].map(csvCell).join(","));
    }
    lines.push([csvCell("TOTAL"), csvCell(""), csvCell(totalOffset), ...(showSerial ? [csvCell("")] : [])].join(","));
    const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-esg-2026.${format === "Excel" ? "xls" : "csv"}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (err) return <WorkspaceShell role="buyer"><ErrorState message={err} /></WorkspaceShell>;

  return (
    <WorkspaceShell role="buyer" padded={false}>
      <div className="flex h-dvh overflow-hidden">
        {/* Config panel */}
        <aside className="flex w-[360px] shrink-0 flex-col border-r border-outline-variant bg-surface-container print:hidden">
          <div className="border-b border-outline-variant p-6">
            <h2 className="flex items-center gap-2 font-headline text-xl font-bold text-on-surface">
              <Icon name="tune" className="text-primary" /> Konfigurasi Laporan
            </h2>
            <p className="mt-1 text-sm text-on-surface-variant">Sesuaikan parameter laporan ESG Anda sebelum melakukan ekspor.</p>
          </div>

          <div className="scrollbar-hide flex-1 space-y-8 overflow-y-auto p-6">
            {/* Period */}
            <div className="space-y-3">
              <label className="block text-sm font-medium uppercase tracking-wider text-on-surface-variant">Periode Laporan</label>
              <div className="relative">
                <select
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="w-full appearance-none rounded-lg border border-outline bg-surface py-3 pl-4 pr-10 text-on-surface outline-none transition-all focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  <option value="ytd">Year to Date (2026)</option>
                  <option value="2025">Tahun Penuh 2025</option>
                  <option value="q4">Q4 2025</option>
                </select>
                <Icon name="expand_more" className="pointer-events-none absolute right-3 top-3.5 text-on-surface-variant" />
              </div>
            </div>

            {/* Projects */}
            <div className="space-y-3">
              <div className="flex items-end justify-between">
                <label className="block text-sm font-medium uppercase tracking-wider text-on-surface-variant">Proyek Termasuk</label>
                <button onClick={() => setSelected(new Set(projects.map((p) => p.name)))} className="text-xs text-primary hover:underline">Pilih Semua</button>
              </div>
              <div className="space-y-2">
                {projects.length === 0 && (
                  <div className="rounded-lg border border-dashed border-outline-variant p-4 text-sm text-on-surface-variant">
                    Belum ada sertifikat. Checkout kredit dahulu untuk membangun laporan ESG.
                  </div>
                )}
                {projects.map((p) => {
                  const on = selected.has(p.name);
                  return (
                    <label
                      key={p.name}
                      className={`flex cursor-pointer items-center rounded-lg border p-3 transition-all ${on ? "border-primary bg-primary/15" : "border-outline bg-surface hover:border-outline-variant"}`}
                    >
                      <input type="checkbox" checked={on} onChange={() => toggleProject(p.name)} className="h-5 w-5 rounded border-outline accent-primary" />
                      <span className="ml-3 text-sm text-on-surface">{p.name}</span>
                      <span className="ml-auto rounded-full border border-outline bg-surface-container px-2 py-1 text-xs text-on-surface-variant">
                        {new Intl.NumberFormat("en", { notation: "compact" }).format(p.vol)} tCO₂e
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Format */}
            <div className="space-y-3">
              <label className="block text-sm font-medium uppercase tracking-wider text-on-surface-variant">Format Ekspor</label>
              <div className="grid grid-cols-3 gap-3">
                {FORMATS.map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setFormat(f.key)}
                    className={`flex flex-col items-center gap-1 rounded-lg border py-3 transition-all ${
                      format === f.key ? "border-primary bg-primary/15 text-primary" : "border-outline bg-surface text-on-surface hover:border-outline-variant"
                    }`}
                  >
                    <Icon name={f.icon} className={format === f.key ? "text-primary" : "text-on-surface-variant"} />
                    <span className="text-xs font-medium">{f.key}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Toggles */}
            <div className="space-y-4 border-t border-outline-variant pt-2">
              <Toggle label="Sertakan Sertifikat" desc="Lampirkan PDF sertifikat per proyek" checked={includeCert} onChange={setIncludeCert} />
              <Toggle label="Tampilkan Serial Number" desc="Detail hash-chain tx & serial" checked={showSerial} onChange={setShowSerial} />
            </div>
          </div>

          <div className="border-t border-outline-variant bg-surface-container p-6">
            <button
              onClick={exportReport}
              disabled={!retirements.length}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3.5 font-bold text-on-primary shadow-[0_0_15px_rgba(212,175,55,0.3)] transition-all hover:bg-primary-fixed active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Icon name="download" /> Ekspor Laporan ({format})
            </button>
            <p className="mt-3 text-center text-xs text-on-surface-variant">
              {format === "PDF" ? "Mengunduh PDF resmi dari API." : "Mengunduh berkas data retirement."}
            </p>
          </div>
        </aside>

        {/* A4 live preview */}
        <main className="relative flex flex-1 justify-center overflow-y-auto bg-surface-container-lowest p-8 print:overflow-visible print:bg-white print:p-0">
          <div className="pointer-events-none absolute inset-0 opacity-20 print:hidden" style={{ backgroundImage: "radial-gradient(#404040 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
          <div className="absolute right-8 top-6 z-10 flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container/80 px-4 py-2 text-sm text-on-surface-variant backdrop-blur-sm print:hidden">
            <span className="h-2 w-2 animate-pulse rounded-full bg-cyan" /> Live Preview Aktif
          </div>

          <div className="z-10 w-[800px] max-w-full shrink-0 bg-white text-gray-900 shadow-2xl">
            <div className="flex h-full flex-col p-12">
              <header className="mb-8 flex items-start justify-between border-b-2 border-gray-200 pb-6">
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-gray-500">Dokumen Resmi</p>
                  <h1 className="font-headline text-3xl font-bold text-gray-900">LAPORAN DAMPAK ESG 2026</h1>
                  <p className="mt-2 text-sm text-gray-600">Periode: {PERIODS[period]}</p>
                </div>
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-yellow-200">
                  <Icon name="waves" className="text-3xl text-on-primary" />
                </div>
              </header>

              {/* Summary */}
              <section className="relative mb-8 overflow-hidden rounded-2xl bg-gray-900 p-8 text-white shadow-lg">
                <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
                <div className="relative z-10">
                  <p className="mb-2 flex items-center gap-2 text-sm font-medium uppercase tracking-wide text-gray-400">
                    <Icon name="eco" className="text-sm text-cyan" /> Total tCO₂e Di-offset
                  </p>
                  <div className="flex items-baseline gap-3">
                    <h2 className="font-headline text-6xl font-black text-cyan">
                      {new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(totalOffset)}
                    </h2>
                    <span className="text-xl font-medium text-gray-400">ton</span>
                  </div>
                  <div className="mt-8 grid grid-cols-2 gap-8 border-t border-gray-800 pt-6">
                    <div>
                      <p className="mb-1 text-xs uppercase tracking-wider text-gray-500">Ekuivalen Mobil</p>
                      <p className="text-lg font-semibold text-white">~{intf(totalOffset / 4.6)} <span className="text-sm font-normal text-gray-400">kendaraan/thn</span></p>
                    </div>
                    <div>
                      <p className="mb-1 text-xs uppercase tracking-wider text-gray-500">Proyek Didukung</p>
                      <p className="text-lg font-semibold text-white">{selected.size} <span className="text-sm font-normal text-gray-400">lokasi aktif</span></p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Chart */}
              <section className="mb-8">
                <h3 className="mb-4 flex items-center gap-2 font-headline text-lg font-bold text-gray-900">
                  <Icon name="trending_up" className="text-gray-500" /> Pertumbuhan Offset Kumulatif
                </h3>
                <div className="h-48 w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-50 p-2">
                  {chart.length ? (
                    <AreaTrend data={chart} x="label" y="value" color="#D4AF37" height={176} unit="tCO₂e" yTickFormatter={(v) => new Intl.NumberFormat("en", { notation: "compact" }).format(v)} />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-gray-500">
                      Belum ada retirement untuk divisualisasikan.
                    </div>
                  )}
                </div>
              </section>

              {/* Retirement table */}
              <section className="flex-1">
                <h3 className="mb-4 flex items-center gap-2 font-headline text-lg font-bold text-gray-900">
                  <Icon name="list_alt" className="text-gray-500" /> Riwayat Retirement {showSerial && "& Serial"}
                </h3>
                <div className="overflow-hidden rounded-xl border border-gray-200">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-gray-200 bg-gray-50 font-medium text-gray-600">
                      <tr>
                        <th className="px-4 py-3">Nama Proyek</th>
                        <th className="px-4 py-3">Tanggal</th>
                        <th className="px-4 py-3 text-right">Volume (tCO₂e)</th>
                        {showSerial && <th className="hidden px-4 py-3 sm:table-cell">Serial ID</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-gray-800">
                      {retirements.length === 0 && (
                        <tr><td colSpan={4} className="px-4 py-6 text-center text-gray-400">Pilih minimal satu proyek.</td></tr>
                      )}
                      {retirements.map((r) => (
                        <tr key={r.serial} className="transition-colors hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium">{r.project}</td>
                          <td className="px-4 py-3 text-gray-500">{fmtDate(r.created_at)}</td>
                          <td className="px-4 py-3 text-right font-semibold">{intf(r.quantity)}</td>
                          {showSerial && <td className="hidden px-4 py-3 font-mono text-xs text-gray-400 sm:table-cell">{r.serial}</td>}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Footer */}
              <footer className="mt-8 flex items-end justify-between border-t border-gray-200 pt-6">
                <div>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">SDG Alignment</p>
                  <div className="flex gap-2">
                    <div className="rounded bg-[#3F7E44] px-2 py-1 text-[10px] font-bold text-white">13 CLIMATE ACTION</div>
                    <div className="rounded bg-[#0A97D9] px-2 py-1 text-[10px] font-bold text-white">14 LIFE BELOW WATER</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="inline-flex -rotate-2 items-center justify-center rounded-full border-2 border-[#D4AF37] px-4 py-1.5 opacity-80">
                    <Icon name="verified" className="mr-1 text-sm text-[#D4AF37]" />
                    <span className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">Verified by BlueLedger</span>
                  </div>
                  <p className="mt-2 text-[10px] text-gray-400">{includeCert ? "Sertifikat terlampir" : "Ringkasan saja"} • Generated on-chain</p>
                </div>
              </footer>
            </div>
          </div>
        </main>
      </div>
    </WorkspaceShell>
  );
}
