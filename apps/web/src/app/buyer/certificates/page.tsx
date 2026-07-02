"use client";

import { useEffect, useMemo, useState } from "react";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";
import { api } from "@/lib/api";
import { ErrorState, Skeleton } from "@/components/states";

/* Certificate table is backed by /buyer/certificates; row-select drives the
   live preview panel (real serial, tCO₂e, hash). */

// ponytail: certificate.pdf endpoint is public — just open it, no auth header needed.
const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const certUrl = (serial: string) => `${BASE}/credits/${encodeURIComponent(serial)}/certificate.pdf`;

type Cert = {
  serial: string; project: string; tco2e: string; vintage: string;
  status: "Tersertifikasi" | "Dipensiunkan"; date: string; hash: string;
};
type ApiCert = {
  serial: string; type: string; project: string; status: string; quantity: number;
  vintage: number; created_at: string; hash: string;
};

function toCert(r: ApiCert): Cert {
  return {
    serial: r.serial, project: r.project, tco2e: Number(r.quantity).toLocaleString("id-ID"),
    vintage: String(r.vintage), status: r.status === "retired" ? "Dipensiunkan" : "Tersertifikasi",
    date: r.created_at?.slice(0, 10) ?? "", hash: r.hash ?? "",
  };
}

const fmtDate = (iso: string) =>
  iso ? new Date(iso).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "—";

const PAGE_SIZE = 6;

export default function Certificates() {
  const [rows, setRows] = useState<Cert[] | null>(null);
  const [selected, setSelected] = useState<string>("");
  const [err, setErr] = useState("");
  const [query, setQuery] = useState("");
  const [vintage, setVintage] = useState("Semua");
  const [page, setPage] = useState(0);

  useEffect(() => {
    api("/buyer/certificates")
      .then((r: ApiCert[]) => {
        const mapped = r.map(toCert);
        setRows(mapped);
        setSelected(mapped[0]?.serial ?? "");
      })
      .catch((e) => setErr(e instanceof Error ? e.message : "Gagal memuat sertifikat"));
  }, []);

  const vintages = useMemo(
    () => ["Semua", ...Array.from(new Set((rows ?? []).map((r) => r.vintage))).sort().reverse()],
    [rows],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (rows ?? []).filter((r) => {
      if (vintage !== "Semua" && r.vintage !== vintage) return false;
      if (needle && !`${r.serial} ${r.project}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [rows, query, vintage]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const clampedPage = Math.min(page, pageCount - 1);
  const paged = filtered.slice(clampedPage * PAGE_SIZE, clampedPage * PAGE_SIZE + PAGE_SIZE);

  const preview = (rows ?? []).find((r) => r.serial === selected) ?? filtered[0] ?? null;

  if (err) return <WorkspaceShell role="buyer"><ErrorState message={err} /></WorkspaceShell>;

  return (
    <WorkspaceShell role="buyer">
      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Left: table */}
        <div className="flex flex-1 flex-col gap-6">
          <div>
            <h1 className="font-headline text-3xl font-bold text-on-surface lg:text-4xl">Sertifikat &amp; Pesanan</h1>
            <p className="mt-2 text-sm text-on-surface-variant">
              Kelola dan unduh sertifikat karbon digital Anda yang divalidasi oleh hash-chain.
            </p>
          </div>

          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-outline-variant bg-surface-container p-4">
            <div className="relative w-full md:w-64">
              <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-lg text-on-surface-variant" />
              <input
                value={query}
                onChange={(e) => { setQuery(e.target.value); setPage(0); }}
                placeholder="Cari No. Serial atau Proyek…"
                className="w-full rounded-lg border border-outline-variant bg-surface py-2 pl-10 pr-4 text-sm text-on-surface outline-none transition-all placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm">
                <Icon name="calendar_today" className="text-base text-on-surface-variant" />
                <select
                  value={vintage}
                  onChange={(e) => { setVintage(e.target.value); setPage(0); }}
                  className="bg-surface text-sm text-on-surface outline-none"
                >
                  {vintages.map((v) => (
                    <option key={v} value={v} className="bg-surface">{v === "Semua" ? "Semua Vintage" : `Vintage ${v}`}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="glass-panel flex-grow overflow-hidden rounded-xl border border-outline-variant">
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-sm">
                <thead className="border-b border-outline-variant bg-surface-variant text-xs uppercase tracking-wider text-on-surface-variant">
                  <tr>
                    <th className="px-6 py-4 font-semibold">No. Serial</th>
                    <th className="px-6 py-4 font-semibold">Proyek</th>
                    <th className="px-6 py-4 text-right font-semibold">tCO₂e</th>
                    <th className="px-6 py-4 text-center font-semibold">Vintage</th>
                    <th className="px-6 py-4 text-center font-semibold">Status</th>
                    <th className="px-6 py-4 font-semibold">Tanggal</th>
                    <th className="px-6 py-4 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {rows === null && (
                    Array.from({ length: 4 }).map((_, i) => (
                      <tr key={i}>
                        <td colSpan={7} className="px-6 py-4"><Skeleton className="h-6 w-full" /></td>
                      </tr>
                    ))
                  )}
                  {rows !== null && paged.length === 0 && (
                    <tr><td colSpan={7} className="px-6 py-12 text-center text-on-surface-variant">Tidak ada sertifikat cocok.</td></tr>
                  )}
                  {rows !== null && paged.map((c) => {
                    const sel = c.serial === selected;
                    return (
                      <tr
                        key={c.serial}
                        onClick={() => setSelected(c.serial)}
                        className={`cursor-pointer border-l-2 transition-colors hover:bg-surface ${
                          sel ? "border-l-primary bg-primary/5" : "border-l-transparent"
                        }`}
                      >
                        <td className={`px-6 py-4 font-mono ${sel ? "text-cyan" : "text-on-surface-variant"}`}>{c.serial}</td>
                        <td className="px-6 py-4 font-medium text-on-surface">{c.project}</td>
                        <td className="px-6 py-4 text-right font-mono text-on-surface">{c.tco2e}</td>
                        <td className="px-6 py-4 text-center text-on-surface-variant">{c.vintage}</td>
                        <td className="px-6 py-4 text-center">
                          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            c.status === "Tersertifikasi" ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400" : "border-rose-500/20 bg-rose-500/10 text-rose-400"
                          }`}>
                            {c.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-on-surface-variant">{fmtDate(c.date)}</td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={(e) => { e.stopPropagation(); window.open(certUrl(c.serial), "_blank"); }}
                            className={`group flex w-full items-center justify-end gap-1 font-medium transition-colors ${sel ? "text-primary" : "text-on-surface-variant hover:text-primary"}`}
                          >
                            Unduh <Icon name="download" className="text-sm transition-transform group-hover:translate-y-0.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-between px-2 text-sm text-on-surface-variant">
            <span>
              {filtered.length === 0 ? "0 sertifikat" : `Menampilkan ${clampedPage * PAGE_SIZE + 1}-${clampedPage * PAGE_SIZE + paged.length} dari ${filtered.length} pesanan`}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={clampedPage === 0}
                className="rounded border border-transparent p-1 transition-all hover:border-outline-variant hover:bg-surface disabled:opacity-40"
              >
                <Icon name="chevron_left" />
              </button>
              <span className="text-xs">{clampedPage + 1}/{pageCount}</span>
              <button
                onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                disabled={clampedPage >= pageCount - 1}
                className="rounded border border-transparent p-1 transition-all hover:border-outline-variant hover:bg-surface disabled:opacity-40"
              >
                <Icon name="chevron_right" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: certificate preview — reflects the selected row */}
        <div className="w-full shrink-0 lg:w-[420px]">
          <div className="glass-panel sticky top-8 flex flex-col gap-6 rounded-xl border border-outline-variant p-6 shadow-[0_0_15px_rgba(212,175,55,0.15)] lg:p-8">
            <div className="flex items-start justify-between border-b border-outline-variant pb-4">
              <div>
                <h2 className="mb-1 text-xs font-semibold uppercase tracking-widest text-primary">Pratinjau Sertifikat</h2>
                <h3 className="max-w-[250px] truncate font-headline text-lg text-on-surface">{preview?.project}</h3>
              </div>
              <div className="rounded-lg border border-outline-variant bg-surface p-2 text-cyan">
                <Icon name="verified" />
              </div>
            </div>

            {preview ? (
            <div className="relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden rounded-lg border border-outline-variant bg-gradient-to-b from-surface-container to-surface p-6">
              <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(#D4AF37 1px, transparent 1px)", backgroundSize: "20px 20px" }} />
              <div className="pointer-events-none absolute inset-3 rounded-sm border border-primary/20" />
              <div className="pointer-events-none absolute inset-4 rounded-sm border border-primary/10" />
              <div className="z-10 text-center">
                <div className="mb-1 text-[10px] uppercase tracking-widest text-on-surface-variant">
                  {preview?.status === "Dipensiunkan" ? "Sertifikat Retirement" : "Sertifikat Penurunan Emisi"}
                </div>
                <div className="mb-2 font-headline text-xl font-bold tracking-tight text-primary">{preview?.tco2e} tCO₂e</div>
                <div className="rounded border border-cyan/20 bg-cyan/10 px-2 py-1 font-mono text-xs text-cyan">{preview?.serial}</div>
              </div>
            </div>
            ) : (
              <div className="flex aspect-[4/3] w-full items-center justify-center rounded-lg border border-dashed border-outline-variant text-center text-sm text-on-surface-variant">
                Belum ada sertifikat untuk dipratinjau.
              </div>
            )}

            <div className="flex flex-col gap-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-on-surface-variant">Vintage</span>
                  <span className="font-medium text-on-surface">{preview?.vintage}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-on-surface-variant">Tanggal Terbit</span>
                  <span className="font-medium text-on-surface">{fmtDate(preview?.date ?? "")}</span>
                </div>
              </div>
              <div className="flex flex-col gap-1 rounded-lg border border-outline-variant bg-surface p-3">
                <span className="flex items-center gap-1 text-xs text-on-surface-variant">
                  <Icon name="link" className="text-[14px]" /> SHA-256 Hash-Chain
                </span>
                <span className="mt-1 break-all font-mono text-[10px] text-cyan opacity-80 md:text-xs">
                  {preview?.hash || "—"}
                </span>
              </div>
            </div>

            <button
              onClick={() => preview && window.open(certUrl(preview.serial), "_blank")}
              disabled={!preview}
              className="mt-2 flex w-full transform items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-primary to-gold-600 px-4 py-3 font-semibold text-on-primary transition-all hover:-translate-y-0.5 hover:shadow-[0_0_20px_rgba(212,175,55,0.3)]"
            >
              <Icon name="download" className="text-[20px]" /> Unduh PDF Resmi
            </button>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
