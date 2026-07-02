"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Icon } from "@/components/icon";
import { AreaTrend } from "@/components/charts";
import { CountUp, FadeIn, Reveal, Stagger, StaggerItem } from "@/components/motion";
import { api } from "@/lib/api";

/* Public, shareable project detail. Real data from /registry/projects/{id} when
   the slug is a project UUID; otherwise (curated explorer links, empty DB) it
   renders the showcase fallback so the page is never broken. */

const HERO_FB = "/img/s-03f1aa657b.png";
const COMPARE_FB = "/img/s-446f85879b.png";
const GALLERY_FB = ["/img/s-a67a57a8a1.png", "/img/s-6278345c5c.png", "/img/s-fd3d4c30a5.png"];
const SDGS: [string, string, string][] = [
  ["13", "#3F7E44", "Climate Action"],
  ["14", "#0A97D9", "Life Below Water"],
  ["8", "#A21942", "Decent Work"],
];

type Detail = {
  id: string; name: string; description: string | null; activity_type: string | null;
  status: string; methodology: string | null; price_per_tco2e: number | null; org: string | null;
  area_ha: number | null; lat: number | null; lng: number | null; ndvi: number | null;
  health_class: string | null; available_tco2e: number | null; vintage: number | null;
  timeseries: { date: string; area_ha: number | null; ndvi: number | null }[];
  photos: { url: string }[];
};

type View = {
  name: string; location: string; org: string; area: string; tco2e: string; ndvi: string;
  areaValue: number; tco2eValue: number; ndviValue: number;
  health: string; price: number; methodology: string; description: string; hero: string;
  compare: string; gallery: string[]; vintage: string; chart: { label: string; value: number }[];
};
type Metric = {
  label: string;
  value: number;
  unit: string;
  format: (n: number) => string;
};

const isUuid = (s: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const num = (n: number | null | undefined, d = 1) =>
  n == null ? "—" : n.toLocaleString("id-ID", { maximumFractionDigits: d });
const healthLabel = (h: string | null) =>
  h === "healthy" ? "Sehat" : h === "degraded" ? "Terdegradasi" : h ? h : "Sehat";
const activityLabel = (a: string | null) =>
  a ? a.charAt(0).toUpperCase() + a.slice(1) : "Karbon Biru";

const FALLBACK_VIEW: View = {
  name: "Mangrove Berau",
  location: "Kalimantan Timur",
  org: "Pokmaswas Segara Hijau",
  area: "142.6",
  tco2e: "48.210",
  ndvi: "0.78",
  areaValue: 142.6,
  tco2eValue: 48210,
  ndviValue: 0.78,
  health: "Sehat",
  price: 320000,
  methodology:
    "Proyek ini menggunakan metodologi Verra VM0033 untuk restorasi ekosistem pesisir. Perhitungan biomassa dilakukan melalui kombinasi citra satelit resolusi tinggi dan verifikasi lapangan berkala oleh tim independen.",
  description: "",
  hero: HERO_FB,
  compare: COMPARE_FB,
  gallery: GALLERY_FB,
  vintage: "2025 - 2026",
  chart: [
    { label: "2021", value: 92 },
    { label: "2022", value: 104 },
    { label: "2023", value: 118 },
    { label: "2024", value: 127 },
    { label: "2025", value: 136 },
    { label: "2026", value: 142 },
  ],
};

function toView(d: Detail): View {
  const photos = d.photos.map((p) => p.url).filter(Boolean);
  const chart = d.timeseries
    .filter((t) => t.area_ha != null)
    .map((t) => ({
      label: new Date(t.date).toLocaleDateString("id-ID", { month: "short", year: "2-digit" }),
      value: Number(t.area_ha),
    }));
  return {
    name: d.name,
    location: activityLabel(d.activity_type),
    org: d.org ?? "Komunitas Pelestari",
    area: num(d.area_ha),
    tco2e: num(d.available_tco2e, 0),
    ndvi: num(d.ndvi, 2),
    areaValue: d.area_ha ?? 0,
    tco2eValue: d.available_tco2e ?? 0,
    ndviValue: d.ndvi ?? 0,
    health: healthLabel(d.health_class),
    price: d.price_per_tco2e ?? 300000,
    methodology:
      d.methodology ??
      "Metodologi Tier-1 Blue Carbon, divalidasi silang dengan citra Sentinel-2 dan verifikasi lapangan.",
    description: d.description ?? "",
    hero: photos[0] ?? HERO_FB,
    compare: photos[1] ?? photos[0] ?? COMPARE_FB,
    gallery: photos.length ? photos.slice(0, 3) : GALLERY_FB,
    vintage: d.vintage ? String(d.vintage) : "2026",
    chart: chart.length ? chart : FALLBACK_VIEW.chart,
  };
}

export default function ProjectPage() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<Detail | null>(null);

  useEffect(() => {
    if (!slug || !isUuid(slug)) return;
    api(`/registry/projects/${slug}`)
      .then(setData)
      .catch(() => {});
  }, [slug]);

  const v = useMemo(() => (data ? toView(data) : FALLBACK_VIEW), [data]);
  const metrics = useMemo<Metric[]>(
    () => [
      {
        label: "Luas Mangrove",
        value: v.areaValue,
        unit: "ha",
        format: (n) => n.toLocaleString("id-ID", { maximumFractionDigits: 1 }),
      },
      {
        label: "tCO₂e Tersedia",
        value: v.tco2eValue,
        unit: "",
        format: (n) => Math.round(n).toLocaleString("id-ID"),
      },
      {
        label: "NDVI Rata-rata",
        value: v.ndviValue,
        unit: "",
        format: (n) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 }),
      },
    ],
    [v]
  );

  function share() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (navigator.share) navigator.share({ title: v.name, url }).catch(() => {});
    else navigator.clipboard?.writeText(url);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <nav className="fixed top-0 z-50 w-full border-b border-white/10 bg-surface/30 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-screen-2xl items-center justify-between px-4 md:h-20 md:px-8">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-yellow-200">
              <Icon name="waves" className="text-on-primary" />
            </div>
            <span className="font-headline text-xl font-bold text-primary">BlueLedger</span>
          </Link>
          <div className="hidden items-center gap-8 md:flex">
            <Link href="/explorer" className="border-b-2 border-primary pb-1 font-headline text-sm font-bold text-primary">Explorer</Link>
            <Link href="/login" className="rounded px-3 py-2 font-headline text-sm text-on-surface/70 transition-colors hover:bg-white/5 hover:text-primary">Marketplace</Link>
          </div>
          <Link href="/login" className="rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-medium text-primary transition-all hover:bg-primary/20 md:px-6 md:py-2.5">
            Masuk
          </Link>
        </div>
      </nav>

      <main className="flex-grow pt-16 md:pt-20">
        {/* Hero */}
        <div className="relative h-[72svh] min-h-[520px] w-full md:h-[60vh]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={v.hero} alt={`Citra ${v.name}`} className="h-full w-full object-cover opacity-80 mix-blend-luminosity" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
          <FadeIn className="pointer-events-none absolute bottom-0 left-0 mx-auto flex h-full w-full max-w-screen-2xl flex-col justify-end p-5 md:p-12 lg:px-24">
            <div className="pointer-events-auto mb-4 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan/30 bg-cyan/10 px-3 py-1 text-sm font-medium text-cyan">
                <Icon name="satellite_alt" className="text-[16px]" /> Satelit-Verified
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                <Icon name="verified" className="text-[16px]" /> High Integrity
              </span>
            </div>
            <h1 className="mb-3 max-w-4xl font-headline text-4xl font-black tracking-tight text-white md:text-7xl">{v.name}</h1>
            <div className="flex flex-wrap items-center gap-3 text-sm text-on-surface-variant md:gap-6 md:text-lg">
              <span className="flex items-center gap-2"><Icon name="location_on" className="text-primary" /> {v.location}</span>
              <span className="flex items-center gap-2"><Icon name="group" className="text-cyan" /> Guardian: {v.org}</span>
            </div>
          </FadeIn>
        </div>

        {/* Two column */}
        <div className="mx-auto flex max-w-screen-2xl flex-col gap-12 px-6 py-12 md:px-12 lg:flex-row lg:px-24">
          {/* Left */}
          <div className="w-full space-y-12 lg:w-2/3">
            {/* Metrics */}
            <section>
              <h2 className="mb-6 flex items-center gap-3 font-headline text-2xl font-bold text-white">
                <Icon name="analytics" className="text-cyan" /> Metrik Proyek
              </h2>
              <Stagger className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
                {metrics.map((m) => (
                  <StaggerItem key={m.label} className="glass-panel group relative overflow-hidden rounded-xl border border-white/5 p-4 md:p-5">
                    <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-cyan/10 blur-xl transition-all group-hover:bg-cyan/20" />
                    <div className="mb-1 text-sm text-on-surface-variant">{m.label}</div>
                    <div className="font-headline text-2xl font-bold text-white">
                      <CountUp value={m.value} format={m.format} />{" "}
                      {m.unit && <span className="text-sm font-normal text-on-surface-variant">{m.unit}</span>}
                    </div>
                  </StaggerItem>
                ))}
                <StaggerItem className="glass-panel relative flex flex-col items-center justify-center overflow-hidden rounded-xl p-4 shadow-[inset_0_0_0_1px_rgba(56,189,248,0.3),0_0_15px_rgba(56,189,248,0.1)] md:p-5">
                  <div className="mb-1 text-xs text-on-surface-variant">Status Kesehatan</div>
                  <div className="flex items-center gap-2 font-headline text-lg font-bold text-cyan">
                    <span className="relative flex h-3 w-3">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan opacity-75" />
                      <span className="relative inline-flex h-3 w-3 rounded-full bg-cyan" />
                    </span>
                    {v.health}
                  </div>
                </StaggerItem>
              </Stagger>
            </section>

            {/* Time-lapse compare */}
            <Reveal className="glass-panel rounded-2xl border border-white/10 p-4 md:p-6">
              <div className="mb-6 flex items-center justify-between">
                <h3 className="font-headline text-xl font-bold text-white">Pertumbuhan Mangrove</h3>
                <div className="flex gap-2 text-sm font-medium">
                  <span className="rounded border border-outline bg-surface px-3 py-1">2019</span>
                  <span className="rounded border border-cyan/30 bg-cyan/20 px-3 py-1 text-cyan">2026</span>
                </div>
              </div>
              <div className="relative h-64 w-full overflow-hidden rounded-xl border border-outline bg-surface-variant">
                <div className="absolute inset-0 bg-cover bg-center opacity-50" style={{ backgroundImage: `url('${v.compare}')` }} />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="relative h-full w-1 cursor-ew-resize bg-primary">
                    <div className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-primary shadow-lg shadow-primary/50">
                      <Icon name="compare_arrows" className="text-sm text-on-primary" />
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Historic chart — real MRV timeseries */}
            <Reveal className="glass-panel rounded-2xl border border-white/10 p-4 md:p-6">
              <h3 className="mb-2 font-headline text-xl font-bold text-white">Pertumbuhan Area Mangrove</h3>
              <p className="mb-4 text-sm text-on-surface-variant">Luas tutupan mangrove (ha) dari analisis Sentinel-2.</p>
              <AreaTrend data={v.chart} x="label" y="value" color="#38bdf8" height={200} unit="ha" />
            </Reveal>

            {/* Methodology + SDG */}
            <Reveal className="space-y-6 leading-relaxed text-on-surface-variant">
              <div>
                <h3 className="mb-3 font-headline text-xl font-bold text-white">Metodologi &amp; Faktor Karbon</h3>
                <p>{v.methodology}</p>
                {v.description && <p className="mt-3">{v.description}</p>}
              </div>
              <div className="pt-4">
                <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-on-surface-variant">
                  Sustainable Development Goals (SDGs)
                </h4>
                <div className="flex flex-wrap gap-3">
                  {SDGS.map(([n, color, label]) => (
                    <span key={n} className="flex items-center gap-2 rounded-lg border border-outline bg-surface px-4 py-2 text-sm">
                      <span className="flex h-6 w-6 items-center justify-center rounded text-xs font-bold text-white" style={{ backgroundColor: color }}>{n}</span>
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>

            {/* Gallery */}
            <Reveal>
              <h3 className="mb-4 font-headline text-xl font-bold text-white">Galeri Foto Lapangan</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-4">
                {v.gallery.map((src, i) => (
                  <div key={i} className="aspect-square overflow-hidden rounded-xl bg-surface">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`Foto lapangan ${i + 1}`} className="h-full w-full object-cover transition-transform duration-500 hover:scale-105" />
                  </div>
                ))}
              </div>
            </Reveal>
          </div>

          {/* Right: purchase card */}
          <div className="relative w-full lg:w-1/3">
            <Reveal className="glass-panel sticky top-24 rounded-2xl border border-primary/20 p-6 shadow-[0_0_30px_rgba(212,175,55,0.05)] md:top-28 md:p-8">
              <div className="mb-6 flex items-start justify-between">
                <h2 className="font-headline text-2xl font-bold text-white">Beli Offset Karbon</h2>
                <Icon name="verified" className="text-3xl text-primary" />
              </div>
              <div className="mb-8">
                <div className="mb-2 bg-gradient-to-r from-primary to-yellow-100 bg-clip-text font-headline text-4xl font-bold text-transparent">
                  Rp {v.price.toLocaleString("id-ID")}
                </div>
                <div className="flex items-center gap-2 text-sm text-on-surface-variant">
                  <span>per tCO₂e</span>
                  <span className="h-1 w-1 rounded-full bg-outline" />
                  <span className="font-medium text-cyan">{v.tco2e} tCO₂e Tersedia</span>
                </div>
              </div>
              <div className="mb-8 space-y-4">
                {[["Vintage", v.vintage], ["Sertifikasi", "Verra VCS"], ["Minimum Pembelian", "10 tCO₂e"]].map(([l, val]) => (
                  <div key={l} className="flex items-center justify-between border-b border-white/5 py-3 text-sm">
                    <span className="text-on-surface-variant">{l}</span>
                    <span className="font-medium text-white">{val}</span>
                  </div>
                ))}
              </div>
              <Link
                href="/login"
                className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-4 font-bold text-on-primary shadow-[0_0_20px_rgba(212,175,55,0.3)] transition-all hover:bg-primary-fixed"
              >
                <Icon name="shopping_cart" /> Beli Offset
              </Link>
              <div className="flex items-center justify-between border-t border-white/10 pt-4">
                <button onClick={share} className="flex items-center gap-2 text-sm text-on-surface-variant transition-colors hover:text-white">
                  <Icon name="share" className="text-[18px]" /> Bagikan Proyek
                </button>
                <Link href="/explorer" aria-label="Verifikasi di registry" className="flex h-10 w-10 items-center justify-center rounded bg-white">
                  <Icon name="qr_code_2" className="text-2xl text-black" />
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </main>

      <footer className="mt-12 w-full border-t border-white/5 bg-surface-container-lowest">
        <div className="mx-auto flex w-full max-w-screen-2xl flex-col items-center justify-between px-12 py-12 md:flex-row">
          <div className="mb-8 md:mb-0">
            <span className="font-headline text-lg font-black text-on-surface">BlueLedger</span>
            <p className="mt-2 text-xs text-on-surface-variant">© 2026 BlueLedger. All rights reserved.</p>
          </div>
          <div className="flex flex-wrap gap-8 text-sm">
            {["Methodology", "Verification", "Privacy Policy", "Terms of Service"].map((l) => (
              <Link key={l} href="/explorer" className="text-on-surface-variant transition-all hover:text-on-surface hover:underline">{l}</Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
