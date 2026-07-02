"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Icon } from "@/components/icon";
import { CountUp, Stagger, StaggerItem } from "@/components/motion";
import { api } from "@/lib/api";
import type { Marker } from "@/components/market-map";

/* Public national registry. Fullscreen MapLibre + floating glass panels.
   Real data from /registry/projects + /registry/stats; curated fallback when
   the registry is empty so the map is never blank at demo time. */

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

const FALLBACK_IMGS = [
  "/img/s-f4683a40fb.png",
  "/img/s-61a1d48173.png",
  "/img/s-c8af49b619.png",
  "/img/s-21d3b4d358.png",
];

type Card = {
  href: string;
  name: string;
  sub: string;
  metric: string;
  value: string;
  status: string;
  gold: boolean;
  img: string;
};

const FALLBACK_CARDS: Card[] = [
  { href: "/project/mangrove-berau", name: "Raja Ampat Mangrove", sub: "Restorasi Ekosistem Pesisir", metric: "Carbon Seq.", value: "24.5 Mt", status: "Verified", gold: false, img: "/img/s-f4683a40fb.png" },
  { href: "/project/sumbawa-seagrass", name: "Sumbawa Seagrass", sub: "Konservasi Padang Lamun", metric: "Area Tercover", value: "15.000 km²", status: "Monitoring", gold: true, img: "/img/s-61a1d48173.png" },
  { href: "/project/delta-mahakam", name: "Delta Mahakam Blue", sub: "Pemberdayaan Masyarakat", metric: "Carbon Seq.", value: "12.8 Mt", status: "Verified", gold: false, img: "/img/s-c8af49b619.png" },
];

type Proj = {
  id: string; name: string; activity_type: string | null; status: string;
  available_tco2e: number | null; lat: number | null; lng: number | null; hero: string | null;
};
type Stats = { area_ha: number; tco2e: number; projects: number; partners: number };
type Verify = {
  valid: boolean; serial: string; status?: string; project?: string;
  vintage?: number; issuable_credits?: number; hash?: string;
};

const compact = (n: number) =>
  new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const intf = (n: number) => Math.round(n).toLocaleString("id-ID");
const pick = (real: number | undefined, fb: number) => (real && real > 0 ? real : fb);
const activityLabel = (a: string | null) =>
  a ? a.charAt(0).toUpperCase() + a.slice(1) : "Karbon Biru";
const statusLabel = (s: string) =>
  s === "monitoring" ? "Monitoring" : s === "verified" ? "Verified" : "Active";

export default function Explorer() {
  const [projects, setProjects] = useState<Proj[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [q, setQ] = useState("");
  const [serial, setSerial] = useState("");
  const [result, setResult] = useState<Verify | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/registry/projects").then(setProjects).catch(() => {});
    api("/registry/stats").then(setStats).catch(() => {});
  }, []);

  const markers = useMemo<Marker[]>(() => {
    const live = projects
      .filter((p) => p.lat != null && p.lng != null)
      .map((p) => ({
        lng: p.lng as number,
        lat: p.lat as number,
        type: (p.activity_type ?? "").toLowerCase().includes("restor")
          ? ("restorasi" as const)
          : ("konservasi" as const),
        name: p.name,
      }));
    return live.length ? live : MARKERS;
  }, [projects]);

  const cards = useMemo<Card[]>(() => {
    if (!projects.length) return FALLBACK_CARDS;
    return projects.map((p, i) => ({
      href: `/project/${p.id}`,
      name: p.name,
      sub: activityLabel(p.activity_type),
      metric: "tCO₂e Tersedia",
      value: compact(p.available_tco2e ?? 0),
      status: statusLabel(p.status),
      gold: p.status === "monitoring",
      img: p.hero ?? FALLBACK_IMGS[i % FALLBACK_IMGS.length],
    }));
  }, [projects]);

  const filtered = useMemo(
    () => cards.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase())),
    [cards, q],
  );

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
    <div className="relative min-h-dvh w-full overflow-hidden bg-[#050508] md:h-dvh">
      <MarketMap markers={markers} />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_0%,_rgba(2,6,23,0.5)_70%,_#020617_100%)]" />

      {/* Top nav */}
      <nav className="glass-panel absolute top-0 z-50 flex w-full items-center justify-between border-b border-white/10 px-4 py-4 md:px-6">
        <Link href="/" className="flex items-center gap-3">
          <Icon name="public" className="text-primary" />
          <span className="text-glow font-headline text-base font-bold tracking-tight text-primary md:text-xl">
            Registry Karbon Biru Nasional
          </span>
        </Link>
        <div className="relative mx-8 hidden max-w-lg flex-1 md:block">
          <Icon name="search" className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari proyek atau lokasi…"
            className="w-full rounded-full border border-white/10 bg-white/5 py-2.5 pl-12 pr-4 text-sm text-on-surface backdrop-blur-md transition-all placeholder:text-on-surface-variant focus:border-cyan/50 focus:bg-white/10 focus:outline-none"
          />
        </div>
        <Link href="/login" className="rounded-full border border-cyan/30 bg-cyan/10 px-5 py-2 text-sm font-medium text-cyan backdrop-blur-md transition-all hover:bg-cyan/20 hover:shadow-[0_0_15px_rgba(56,189,248,0.2)]">
          Masuk
        </Link>
      </nav>

      {/* Mobile cockpit: map remains behind, controls become a scrollable sheet. */}
      <section className="absolute inset-x-4 bottom-4 top-20 z-40 overflow-y-auto rounded-2xl border border-white/10 bg-background/78 p-4 backdrop-blur-xl md:hidden">
        <div className="relative mb-4">
          <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari proyek atau lokasi..."
            className="min-h-11 w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-10 pr-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-cyan/50 focus:outline-none"
          />
        </div>

        <div className="mb-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-cyan/20 bg-cyan/10 p-3">
            <div className="text-[10px] uppercase tracking-wider text-cyan">Area</div>
            <div className="font-headline text-xl font-bold text-cyan">
              <CountUp value={pick(stats?.area_ha, 1_200_000)} format={compact} />
            </div>
          </div>
          <div className="rounded-xl border border-primary/20 bg-primary/10 p-3">
            <div className="text-[10px] uppercase tracking-wider text-primary">tCO2e</div>
            <div className="font-headline text-xl font-bold text-primary">
              <CountUp value={pick(stats?.tco2e, 48_200_000)} format={compact} />
            </div>
          </div>
        </div>

        <form onSubmit={verify} className="mb-5 rounded-xl border border-white/10 bg-black/30 p-3">
          <label htmlFor="serial-mobile" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            Verifikasi serial
          </label>
          <div className="relative">
            <input
              id="serial-mobile"
              value={serial}
              onChange={(e) => setSerial(e.target.value)}
              placeholder="BL-..."
              className="min-h-11 w-full rounded-lg border border-white/10 bg-black/40 py-2 pl-3 pr-10 text-sm text-on-surface placeholder:text-white/30 focus:border-primary focus:outline-none"
            />
            <button type="submit" aria-label="Verifikasi serial" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-on-surface-variant hover:text-primary">
              <Icon name={busy ? "hourglass_empty" : "qr_code_scanner"} className="text-[20px]" />
            </button>
          </div>
          {result && (
            <div className={`mt-3 rounded-lg border p-3 text-xs ${result.valid ? "border-cyan/30 bg-cyan/10 text-cyan" : "border-rose-500/30 bg-rose-500/10 text-rose-300"}`}>
              {result.valid ? `Valid: ${result.project} · ${result.status}` : "Serial tidak ditemukan"}
            </div>
          )}
        </form>

        <div className="mb-3 flex items-center justify-between">
          <div className="font-headline text-sm font-semibold text-white">Proyek Unggulan</div>
          <div className="text-xs text-on-surface-variant">{filtered.length} hasil</div>
        </div>
        <Stagger className="space-y-3">
          {filtered.map((p) => (
            <StaggerItem key={p.href}>
              <Link href={p.href} className="flex min-h-28 overflow-hidden rounded-xl border border-white/10 bg-white/5">
                <div className="w-28 shrink-0 bg-cover bg-center" style={{ backgroundImage: `url('${p.img}')` }} />
                <div className="min-w-0 flex-1 p-3">
                  <div className="truncate font-headline text-sm font-bold text-on-surface">{p.name}</div>
                  <div className="mt-1 truncate text-xs text-on-surface-variant">{p.sub}</div>
                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-2">
                    <span className="text-[10px] uppercase tracking-wider text-on-surface-variant">{p.status}</span>
                    <span className={`font-headline text-sm font-bold ${p.gold ? "text-primary" : "text-cyan"}`}>{p.value}</span>
                  </div>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* Left: KPIs */}
      <aside className="glass-panel absolute bottom-32 left-6 top-24 z-40 hidden w-80 flex-col gap-8 overflow-y-auto rounded-2xl p-6 scrollbar-hide md:flex">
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
                <CountUp value={pick(stats?.area_ha, 1_200_000)} format={compact} />{" "}
                <span className="text-sm font-normal text-on-surface-variant">ha</span>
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
            <span className="font-headline text-3xl font-bold tracking-tight text-primary">
              <CountUp value={pick(stats?.tco2e, 48_200_000)} format={compact} />
            </span>
          </div>
          <div>
            <div className="mb-1 flex items-start justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-on-surface-variant">Jumlah Komunitas</span>
              <Icon name="groups" className="text-[16px] text-on-surface-variant" />
            </div>
            <span className="font-headline text-2xl font-bold tracking-tight text-white">
              <CountUp value={pick(stats?.partners, 85)} format={intf} />{" "}
              <span className="text-sm font-normal text-on-surface-variant">Mitra Aktif</span>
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
      <div className="glass-panel absolute right-6 top-24 z-40 hidden w-72 rounded-2xl p-5 md:block">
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
          <button type="submit" aria-label="Verifikasi serial" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-on-surface-variant transition-colors hover:bg-white/5 hover:text-primary">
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
      <div className="pointer-events-none absolute bottom-6 left-6 right-6 z-40 hidden flex-col items-end gap-6 md:flex md:flex-row">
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
            {q && <span className="text-xs text-on-surface-variant">· {filtered.length} hasil</span>}
          </div>
          <div className="scrollbar-hide flex snap-x gap-4 overflow-x-auto px-2 pb-4 pt-1">
            {filtered.length === 0 && (
              <div className="glass-panel flex h-[180px] w-full items-center justify-center rounded-xl text-sm text-on-surface-variant">
                Tidak ada proyek cocok dengan “{q}”.
              </div>
            )}
            {filtered.map((p) => (
              <Link
                key={p.href}
                href={p.href}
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
