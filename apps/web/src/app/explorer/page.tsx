"use client";

import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Icon } from "@/components/icon";
import { api } from "@/lib/api";
import type { Marker } from "@/components/market-map";

/* Ported from Stitch scr_explorer — public national registry. Fullscreen
   MapLibre + floating glass panels. ponytail: mock KPIs + featured projects;
   wire to a public /registry endpoint later. */

const MarketMap = dynamic(() => import("@/components/market-map").then((m) => m.MarketMap), {
  ssr: false,
});

const MARKERS: Marker[] = [
  { lng: 117.9, lat: 2.05, type: "konservasi", name: "Mangrove Berau" },
  { lng: 130.5, lat: -0.5, type: "restorasi", name: "Raja Ampat" },
  { lng: 117.4, lat: -8.6, type: "konservasi", name: "Sumbawa Seagrass" },
  { lng: 117.5, lat: -0.7, type: "restorasi", name: "Delta Mahakam" },
  { lng: 104.0, lat: -2.1, type: "konservasi", name: "Gambut Merang" },
  { lng: 112.83, lat: -7.31, type: "restorasi", name: "Wonorejo" },
];

const FEATURED = [
  { slug: "mangrove-berau", name: "Raja Ampat Mangrove", sub: "Restorasi Ekosistem Pesisir", metric: "Carbon Seq.", value: "24.5 Mt", status: "Verified", gold: false,
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuB_dAQXO07gdMIULv2OvWZ8b77_HWiPE0pO6CeGjGhp4tu8Y3-rPj_GKkBMoccHuj7qZZ2ri4DeFqfigy5k9LhpaMhPKA6HEpYQ4EHvD-808j9Bf_J229_vnQmv2ubCm9wnaEFxDPlTDZ-Fqqh9HwUVBlMVXYD8sOvtAneHltrZpJ2DOqrj32mdfbZ2emYFi-z3W6-azXKrgbrSXQOxBu3RRF2IwNEVSTHSDtDb6r2EZ_L0tfL19Eg_XA5g9cM_SdoG1XVOb3noWvrq" },
  { slug: "sumbawa-seagrass", name: "Sumbawa Seagrass", sub: "Konservasi Padang Lamun", metric: "Area Tercover", value: "15.000 km²", status: "Monitoring", gold: true,
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDYZ9TsnQWqdwK9aRMz3ZnW4DECbTsHa3TmP3W9u7TN5hwxORa-mWjZeTfJHeG2Uqvkpg7VOfFPyPnpQftGGtfv7nedB0xRBSz0-_0bPJYlufFOOVEDbkqk_iVcaRYTsuDgT0CMlYsDVXQL42yJrglZUX4ZAkxY6Kctk25hLSmIYfdFY14KXdbQm9dvCb6fSvhHMMrtdoyZfRQemUMYbgRGp6KZwoULIUjNtrU8giTCdLqPyXy46wMkNzQJe33m-0-u4PzLPrBxS5_W" },
  { slug: "delta-mahakam", name: "Delta Mahakam Blue", sub: "Pemberdayaan Masyarakat", metric: "Carbon Seq.", value: "12.8 Mt", status: "Verified", gold: false,
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCieyZ1LDYuLSXe3x2QyrqvHrwwWbCX_OdzAx6V9QZjw7u3AQ5Dd2E1VBJWNPB_l53CJRCI4rSOaW2RR9HVgBaQ-uwDmlkS5tkVgFAF7-seSFq0qdBkh-hYVGxI4OF469hHkFBVfa70wxrJfif--hCVHhpPwkGIXRYWiL8-i5mvSlBrzXFCu-u5mHGgrY1dUmRkjEP4vmtLT4Qfr2wsNPTKcrgmi5IMNp6_7x9rqXgB9S3kQKKsb06dncaDGFRIejo00asiiU6M_smq" },
];

type Verify = {
  valid: boolean; serial: string; status?: string; project?: string; activity_type?: string;
  vintage?: number; tco2e?: number; issuable_credits?: number; hash?: string;
};

export default function Explorer() {
  const [serial, setSerial] = useState("");
  const [result, setResult] = useState<Verify | null>(null);
  const [busy, setBusy] = useState(false);

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!serial.trim()) return;
    setBusy(true);
    setResult(null);
    try {
      setResult(await api(`/registry/verify/${encodeURIComponent(serial.trim())}`));
    } catch {
      setResult({ valid: false, serial: serial.trim() });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#050508]">
      <MarketMap markers={MARKERS} />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_0%,_rgba(2,6,23,0.5)_70%,_#020617_100%)]" />

      {/* Top nav */}
      <nav className="glass-panel absolute top-0 z-50 flex w-full items-center justify-between border-b border-white/10 px-6 py-4">
        <Link href="/" className="flex items-center gap-3">
          <Icon name="public" className="text-primary" />
          <span className="text-glow font-headline text-xl font-bold tracking-tight text-primary">
            Registry Karbon Biru Nasional
          </span>
        </Link>
        <div className="relative mx-8 hidden max-w-lg flex-1 md:block">
          <Icon name="search" className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant" />
          <input
            placeholder="Cari proyek atau lokasi…"
            className="w-full rounded-full border border-white/10 bg-white/5 py-2.5 pl-12 pr-4 text-sm text-on-surface backdrop-blur-md transition-all placeholder:text-on-surface-variant focus:border-cyan/50 focus:bg-white/10 focus:outline-none"
          />
        </div>
        <Link href="/login" className="rounded-full border border-cyan/30 bg-cyan/10 px-5 py-2 text-sm font-medium text-cyan backdrop-blur-md transition-all hover:bg-cyan/20 hover:shadow-[0_0_15px_rgba(56,189,248,0.2)]">
          Masuk
        </Link>
      </nav>

      {/* Left: KPIs */}
      <aside className="glass-panel absolute bottom-32 left-6 top-24 z-40 flex w-80 flex-col gap-8 overflow-y-auto rounded-2xl p-6 scrollbar-hide">
        <div className="space-y-1">
          <h2 className="font-headline text-lg font-semibold tracking-wide text-on-surface">Metrik Portofolio</h2>
          <p className="text-xs text-on-surface-variant">Data real-time dari node jaringan</p>
        </div>
        <div className="flex flex-col gap-6">
          <div>
            <div className="mb-1 flex items-start justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-on-surface-variant">Total Ha Terpantau</span>
              <Icon name="satellite_alt" className="text-[16px] text-cyan/50" />
            </div>
            <div className="flex items-end justify-between">
              <span className="text-glow font-headline text-3xl font-bold tracking-tight text-cyan">
                1.2M <span className="text-sm font-normal text-on-surface-variant">ha</span>
              </span>
              <svg className="h-8 w-20" viewBox="0 0 100 30">
                <path d="M0,25 Q10,20 20,25 T40,15 T60,20 T80,5 T100,10" fill="none" stroke="#38bdf8" strokeLinecap="round" strokeWidth="2" />
              </svg>
            </div>
          </div>
          <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          <div>
            <div className="mb-1 flex items-start justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-on-surface-variant">Total tCO₂e Terverifikasi</span>
              <Icon name="co2" className="text-[16px] text-primary/50" />
            </div>
            <span className="font-headline text-3xl font-bold tracking-tight text-primary">48.2M</span>
          </div>
          <div>
            <div className="mb-1 flex items-start justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-on-surface-variant">Jumlah Komunitas</span>
              <Icon name="groups" className="text-[16px] text-on-surface-variant" />
            </div>
            <span className="font-headline text-2xl font-bold tracking-tight text-white">
              85 <span className="text-sm font-normal text-on-surface-variant">Mitra Aktif</span>
            </span>
          </div>
          <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          <div>
            <span className="mb-3 block text-xs font-medium uppercase tracking-wider text-on-surface-variant">Kredit Terbit vs Retired</span>
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div className="h-full bg-cyan" style={{ width: "65%" }} />
              <div className="h-full bg-primary" style={{ width: "35%" }} />
            </div>
            <div className="mt-2 flex justify-between text-xs">
              <div className="flex items-center gap-1.5 text-cyan"><span className="h-1.5 w-1.5 rounded-full bg-cyan" /> Terbit (65%)</div>
              <div className="flex items-center gap-1.5 text-primary"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> Retired (35%)</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Right: verify */}
      <div className="glass-panel absolute right-6 top-24 z-40 w-72 rounded-2xl p-5">
        <h3 className="mb-4 flex items-center gap-2 font-headline text-sm font-semibold text-primary">
          <Icon name="verified_user" className="text-[18px]" /> Verifikasi Kredit
        </h3>
        <form onSubmit={verify} className="relative">
          <input
            value={serial}
            onChange={(e) => setSerial(e.target.value)}
            placeholder="Cek serial (BL-…)"
            className="w-full rounded-xl border border-white/10 bg-black/40 py-2.5 pl-3 pr-10 text-sm text-on-surface transition-all placeholder:text-white/30 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-on-surface-variant transition-colors hover:bg-white/5 hover:text-primary">
            <Icon name={busy ? "hourglass_empty" : "qr_code_scanner"} className="text-[20px]" />
          </button>
        </form>
        {result && (
          <div className={`mt-3 rounded-xl border p-3 text-xs ${result.valid ? "border-cyan/30 bg-cyan/10" : "border-rose-500/30 bg-rose-500/10"}`}>
            {result.valid ? (
              <>
                <div className="flex items-center gap-1.5 font-semibold text-cyan">
                  <Icon name="verified" className="text-[16px]" /> Serial Valid
                </div>
                <div className="mt-2 space-y-1 text-on-surface-variant">
                  <div className="flex justify-between"><span>Proyek</span><span className="text-on-surface">{result.project}</span></div>
                  <div className="flex justify-between"><span>Vintage</span><span className="text-on-surface">{result.vintage}</span></div>
                  <div className="flex justify-between"><span>Status</span><span className="uppercase text-primary">{result.status}</span></div>
                  <div className="flex justify-between"><span>Kredit</span><span className="text-on-surface">{result.issuable_credits?.toLocaleString("id-ID")} tCO₂e</span></div>
                </div>
                <div className="mt-2 break-all font-mono text-[9px] text-on-surface-variant">
                  {result.hash}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-1.5 font-semibold text-rose-400">
                <Icon name="error" className="text-[16px]" /> Serial tidak ditemukan
              </div>
            )}
          </div>
        )}
        <p className="mt-3 text-center text-[10px] text-on-surface-variant">
          Pastikan aset terdaftar di buku besar publik.
        </p>
      </div>

      {/* Bottom: legend + featured */}
      <div className="pointer-events-none absolute bottom-6 left-6 right-6 z-40 flex flex-col items-end gap-6 md:flex-row">
        <div className="glass-panel pointer-events-auto flex min-w-[180px] shrink-0 flex-col gap-3 rounded-xl p-4">
          <span className="mb-1 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Status Proyek</span>
          {[["bg-cyan", "Verified Active"], ["bg-primary", "Monitoring Phase"], ["bg-rose-500", "Intervention Alert"]].map(([c, l]) => (
            <div key={l} className="flex items-center gap-3 text-xs text-white/90">
              <span className={`h-2.5 w-2.5 rounded-full border border-white/20 ${c}`} /> {l}
            </div>
          ))}
        </div>
        <div className="pointer-events-auto w-full flex-1 overflow-hidden">
          <div className="mb-3 flex items-center gap-2 px-2">
            <Icon name="star" className="text-[16px] text-on-surface-variant" />
            <span className="font-headline text-sm font-semibold text-white">Proyek Unggulan</span>
          </div>
          <div className="scrollbar-hide flex snap-x gap-4 overflow-x-auto px-2 pb-4 pt-1">
            {FEATURED.map((p) => (
              <Link
                key={p.slug}
                href={`/project/${p.slug}`}
                className="glass-panel group w-[260px] shrink-0 snap-start overflow-hidden rounded-xl transition-all hover:-translate-y-1 hover:border-cyan/50"
              >
                <div className="relative h-28 overflow-hidden">
                  <div className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110" style={{ backgroundImage: `url('${p.img}')` }} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                  <div className="absolute right-2 top-2 flex items-center gap-1 rounded-full border border-white/10 bg-black/50 px-2 py-0.5 backdrop-blur-md">
                    <span className={`h-1.5 w-1.5 rounded-full ${p.gold ? "bg-primary" : "animate-pulse bg-cyan"}`} />
                    <span className="text-[10px] text-white">{p.status}</span>
                  </div>
                </div>
                <div className="bg-black/20 p-4">
                  <h4 className={`truncate font-headline text-sm font-bold text-white transition-colors ${p.gold ? "group-hover:text-primary" : "group-hover:text-cyan"}`}>
                    {p.name}
                  </h4>
                  <p className="mt-1 truncate text-xs text-on-surface-variant">{p.sub}</p>
                  <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
                    <span className="text-[10px] uppercase tracking-wider text-on-surface-variant">{p.metric}</span>
                    <span className={`font-headline text-sm font-bold ${p.gold ? "text-primary" : "text-cyan"}`}>{p.value}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
