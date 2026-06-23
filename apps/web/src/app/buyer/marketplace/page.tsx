"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";
import { api } from "@/lib/api";
import type { Marker } from "@/components/market-map";

/* Ported from Stitch scr_market. ponytail: seed listings + decorative map
   for now — wire to a public /listings endpoint when Phase 3/4 (credits,
   registry) lands. Buy button is a placeholder until checkout exists. */

const MarketMap = dynamic(() => import("@/components/market-map").then((m) => m.MarketMap), {
  ssr: false,
});

const MARKET_IMG_1 =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuAFJRAxWMcdZx5WAYAjKUvKdRPV5MWXqYcjiukpTLyq3J_QvnXt55D4oyhz4h2cAwmen6EQXPJgNzYoMWT-_g9UF_05s8syAG-pvsQKIT_zyB89sPPmXXql-gsh3wWkLlWXTOSYgmszTQAlLxV1dpPR4l3Sebt-1Ou3c6SBKuilX3PHHIZIAptFqmrLKeGADNKwFKZT9ZLDncX2sRCB-vuchF6MhhCr79huCD-h-Yph-Gm3M6ZrNbdZW6jbLYqcpVNiG3uqlo_pcUaQ";
const MARKET_IMG_2 =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDrmhjqSfXw6SdavVCyId0GU-0TodIqizdd46eqadnux8ffK35Q82-lsGTqyM0n1fVkGrk0uWT8Acz0TrzNlvX3MkhhjdxDEEn9DpMUL-S4Rl3FXB3USSeXm8-l6DkoJa2ebrjHwqCl1F0JAmjsrrFsCnXWyGCm1vEdHJd309fWjiz3ph63lj_0CligSNxwikkojbGcOg_E1YpdCCvLAosEKo8dO8AK43AoWk50GmDCQ9uLXoRE18IPlp6aq3vmHpHBzhPrqdbrrmIU";

type Listing = {
  serial?: string;
  name: string;
  region: string;
  guardian: string;
  type: "konservasi" | "restorasi";
  lng: number;
  lat: number;
  tco2e: string;
  price: string;
  confidence: "high" | "standard";
  impactIcon: string;
  impact: string;
  img: string;
};

type ApiListing = {
  serial: string; project: string; activity_type: string | null; confidence: string | null;
  vintage: number; price_per_tco2e: number; available_qty: number; tco2e: number;
  lat: number | null; lng: number | null;
};

function toCard(r: ApiListing): Listing {
  const type = r.activity_type === "restorasi" ? "restorasi" : "konservasi";
  return {
    serial: r.serial, name: r.project, region: `Vintage ${r.vintage}`, guardian: "Komunitas Mitra",
    type, lng: r.lng ?? 118, lat: r.lat ?? -2,
    tco2e: Number(r.available_qty).toLocaleString("id-ID"),
    price: Number(r.price_per_tco2e).toLocaleString("id-ID"),
    confidence: r.confidence === "high" ? "high" : "standard",
    impactIcon: "co2", impact: `${Number(r.tco2e).toLocaleString("id-ID")} tCO₂e diukur satelit`,
    img: type === "restorasi" ? MARKET_IMG_2 : MARKET_IMG_1,
  };
}

const LISTINGS: Listing[] = [
  {
    name: "Mangrove Berau", region: "Kalimantan Timur", guardian: "Pokmaswas Segara Hijau",
    type: "konservasi", lng: 117.9, lat: 2.05, tco2e: "45.000", price: "320.000",
    confidence: "high", impactIcon: "pets", impact: "Melindungi 200+ spesies endemik", img: MARKET_IMG_1,
  },
  {
    name: "Gambut Merang", region: "Sumatra Selatan", guardian: "Koperasi Rimba Raya",
    type: "restorasi", lng: 104.0, lat: -2.1, tco2e: "120.500", price: "280.000",
    confidence: "standard", impactIcon: "water_drop", impact: "Memulihkan tata air alami", img: MARKET_IMG_2,
  },
  {
    name: "Mangrove Benoa", region: "Bali", guardian: "Kelompok Wana Lestari",
    type: "konservasi", lng: 115.22, lat: -8.73, tco2e: "18.200", price: "350.000",
    confidence: "high", impactIcon: "diversity_3", impact: "Wisata edukasi pesisir warga", img: MARKET_IMG_1,
  },
  {
    name: "Mangrove Wonorejo", region: "Jawa Timur", guardian: "Forum Pesisir Surabaya",
    type: "restorasi", lng: 112.83, lat: -7.31, tco2e: "34.800", price: "265.000",
    confidence: "standard", impactIcon: "waves", impact: "Tanggul alami banjir rob", img: MARKET_IMG_2,
  },
];

const FILTERS = ["Lokasi", "Harga", "Vintage", "Jenis", "Tingkat Keyakinan"];

function ListingCard({ p, onBuy, busy }: { p: Listing; onBuy: (s: string) => void; busy: boolean }) {
  return (
    <div className="glass-panel group overflow-hidden rounded-xl transition-colors duration-300 hover:border-primary/50">
      <div className="relative h-32 w-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={p.img}
          alt={`Citra satelit ${p.name}`}
          className="h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-100"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-surface-container-highest to-transparent" />
        <div className="absolute bottom-4 left-4 right-4">
          <h3 className="font-headline text-2xl font-bold text-on-surface">{p.name}</h3>
          <p className="mt-1 text-xs text-on-surface-variant">{p.region}</p>
        </div>
      </div>
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center gap-2 border-b border-surface-container-high pb-4">
          <Icon name="shield_person" className="text-[18px] text-on-surface-variant" />
          <span className="text-xs text-on-surface-variant">Guardian:</span>
          <span className="text-base text-on-surface">{p.guardian}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="flex items-center gap-1 rounded border border-secondary bg-secondary/10 px-2 py-1 text-xs text-secondary">
            <Icon name="satellite_alt" className="text-[14px]" /> Satelit-Verified
          </span>
          {p.confidence === "high" ? (
            <span className="flex items-center gap-1 rounded border border-primary bg-primary/10 px-2 py-1 text-xs text-primary">
              <Icon name="verified" className="text-[14px]" /> Keyakinan Tinggi
            </span>
          ) : (
            <span className="flex items-center gap-1 rounded border border-outline px-2 py-1 text-xs text-on-surface-variant">
              <Icon name="check_circle" className="text-[14px]" /> Terverifikasi Standar
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4 rounded-lg bg-surface-container-low p-4">
          <div>
            <p className="mb-1 text-xs text-on-surface-variant">tCO₂e tersedia</p>
            <p className="text-base font-bold text-on-surface">{p.tco2e}</p>
          </div>
          <div>
            <p className="mb-1 text-xs text-on-surface-variant">Harga per ton (Rp)</p>
            <p className="text-base font-bold text-secondary">{p.price}</p>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-on-surface-variant">
            <Icon name={p.impactIcon} className="text-[18px] text-secondary" />
            <span className="text-xs">{p.impact}</span>
          </div>
          <button
            onClick={() => p.serial && onBuy(p.serial)}
            disabled={!p.serial || busy}
            title={p.serial ? "" : "Listing demo — terbitkan kredit dulu di MRV Studio"}
            className="shrink-0 rounded-lg bg-primary px-6 py-2 text-sm font-semibold text-on-primary shadow-[0_0_15px_rgba(212,175,55,0.3)] transition-colors hover:bg-primary-fixed disabled:opacity-50"
          >
            {busy ? "…" : "Beli"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Marketplace() {
  const [cards, setCards] = useState<Listing[]>(LISTINGS);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    api("/market/listings")
      .then((rows: ApiListing[]) => {
        if (rows.length) setCards(rows.map(toCard));
      })
      .catch(() => {});
  }, []);

  async function buy(serial: string) {
    setBusy(serial);
    setMsg("");
    try {
      const r = await api("/market/checkout", {
        method: "POST",
        body: JSON.stringify({ serials: [serial], simulate: true }),
      });
      setMsg(`✓ Berhasil beli ${serial} — Rp ${Number(r.total).toLocaleString("id-ID")}. Sertifikat terbit, cek dashboard dampak.`);
      const rows: ApiListing[] = await api("/market/listings").catch(() => []);
      setCards(rows.length ? rows.map(toCard) : cards.filter((c) => c.serial !== serial));
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Gagal checkout");
    } finally {
      setBusy("");
    }
  }

  const markers: Marker[] = cards
    .filter((c) => c.lng && c.lat)
    .map((p) => ({ lng: p.lng, lat: p.lat, type: p.type, name: p.name }));

  return (
    <WorkspaceShell role="buyer" padded={false}>
      <div className="flex h-dvh flex-col overflow-hidden md:flex-row">
        {/* Left: interactive map */}
        <section className="relative h-80 shrink-0 overflow-hidden border-b border-surface-container-high md:h-full md:w-1/2 md:border-b-0 md:border-r">
          <MarketMap markers={markers} />
          <div
            className="pointer-events-none absolute inset-0 z-[15] opacity-10"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)",
              backgroundSize: "40px 40px",
            }}
          />
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-6">
            <div className="glass-panel-glow pointer-events-auto flex w-full max-w-md items-center justify-between gap-4 rounded-xl p-4">
              <div>
                <p className="text-xs uppercase tracking-wide text-on-surface-variant">
                  Total tCO₂e Tersedia
                </p>
                <p className="mt-1 font-headline text-3xl text-primary">1.2M</p>
              </div>
              <div className="hidden h-10 w-px bg-white/10 md:block" />
              <div>
                <p className="text-xs uppercase tracking-wide text-on-surface-variant">
                  Jumlah Proyek
                </p>
                <p className="mt-1 font-headline text-3xl text-secondary">48</p>
              </div>
            </div>
            <div className="glass-panel pointer-events-auto flex items-center gap-4 self-end rounded-lg p-3">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-primary shadow-[0_0_8px_rgba(212,175,55,0.8)]" />
                <span className="text-xs text-on-surface-variant">Konservasi</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-secondary shadow-[0_0_8px_rgba(56,189,248,0.8)]" />
                <span className="text-xs text-on-surface-variant">Restorasi</span>
              </div>
            </div>
          </div>
        </section>

        {/* Right: scrollable listings */}
        <section className="flex h-full flex-col bg-surface-container-lowest md:w-1/2">
          <div className="glass-panel sticky top-0 z-30 border-b border-surface-container-high p-6">
            <div className="flex flex-wrap items-center gap-3">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  className="flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container px-4 py-2 text-xs text-on-surface transition-colors hover:border-secondary"
                >
                  {f}
                  <Icon name="arrow_drop_down" className="text-[16px]" />
                </button>
              ))}
              <div className="min-w-[100px] flex-1" />
              <button className="flex items-center gap-1 text-xs text-secondary transition-opacity hover:opacity-80">
                <Icon name="sort" className="text-[16px]" /> Urutkan
              </button>
            </div>
          </div>
          <div className="scrollbar-hide flex flex-1 flex-col gap-6 overflow-y-auto p-6 pb-16">
            {msg && (
              <div className="rounded-lg border border-cyan/30 bg-cyan/10 px-4 py-3 text-sm text-cyan">
                {msg}
              </div>
            )}
            {cards.map((p) => (
              <ListingCard key={p.serial ?? p.name} p={p} onBuy={buy} busy={busy === p.serial} />
            ))}
          </div>
        </section>
      </div>
    </WorkspaceShell>
  );
}
