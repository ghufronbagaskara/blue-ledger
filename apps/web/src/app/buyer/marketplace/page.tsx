"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";
import { Stagger, StaggerItem } from "@/components/motion";
import { ErrorState, Skeleton } from "@/components/states";
import { api } from "@/lib/api";
import type { Marker } from "@/components/market-map";

/* Marketplace is backed by /market/listings and /market/checkout. */

const MarketMap = dynamic(() => import("@/components/market-map").then((m) => m.MarketMap), {
  ssr: false,
});

const MARKET_IMG_1 =
  "/img/s-0d53a8378d.png";
const MARKET_IMG_2 =
  "/img/s-2dd2ceb08b.png";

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

const parseId = (s: string) => Number(String(s).replace(/[^0-9]/g, "")) || 0;
type Jenis = "all" | "konservasi" | "restorasi";
type Conf = "all" | "high" | "standard";
type Sort = "price-asc" | "price-desc" | "tco2e";
const SORTS: { key: Sort; label: string }[] = [
  { key: "tco2e", label: "tCO₂e terbanyak" },
  { key: "price-asc", label: "Harga termurah" },
  { key: "price-desc", label: "Harga tertinggi" },
];

function ListingCard({ p, onBuy, busy }: { p: Listing; onBuy: (s: string, simulate: boolean) => void; busy: boolean }) {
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
          <div className="flex shrink-0 flex-col gap-2">
            <button
              onClick={() => p.serial && onBuy(p.serial, true)}
              disabled={!p.serial || busy}
              title={p.serial ? "" : "Listing demo — terbitkan kredit dulu di MRV Studio"}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-[0_0_15px_rgba(212,175,55,0.3)] transition-colors hover:bg-primary-fixed disabled:opacity-50"
            >
              {busy ? "…" : "Beli Instan"}
            </button>
            <button
              onClick={() => p.serial && onBuy(p.serial, false)}
              disabled={!p.serial || busy}
              className="rounded-lg border border-cyan/30 px-4 py-2 text-xs font-medium text-cyan transition-colors hover:bg-cyan/10 disabled:opacity-50"
            >
              Gateway
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Marketplace() {
  const [cards, setCards] = useState<Listing[] | null>(null);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [jenis, setJenis] = useState<Jenis>("all");
  const [conf, setConf] = useState<Conf>("all");
  const [sort, setSort] = useState<Sort>("tco2e");

  useEffect(() => {
    api("/market/listings")
      .then((rows: ApiListing[]) => {
        setCards(rows.map(toCard));
      })
      .catch((e) => setErr(e instanceof Error ? e.message : "Gagal memuat listing"));
  }, []);

  async function buy(serial: string, simulate: boolean) {
    setBusy(serial);
    setMsg("");
    try {
      const r = await api("/market/checkout", {
        method: "POST",
        body: JSON.stringify({ serials: [serial], simulate }),
      });
      if (r.status === "paid") {
        setMsg(`✓ Berhasil beli ${serial} — Rp ${Number(r.total).toLocaleString("id-ID")}. Sertifikat terbit, cek dashboard dampak.`);
      } else {
        const ins = r.payment?.instructions;
        setMsg(`Menunggu pembayaran ${serial} — Rp ${Number(r.total).toLocaleString("id-ID")}. ${ins?.bank ? `${ins.bank} VA ${ins.va_number}` : "Instruksi gateway dibuat."}`);
      }
      const rows: ApiListing[] = await api("/market/listings").catch(() => []);
      setCards(rows.map(toCard));
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Gagal checkout");
    } finally {
      setBusy("");
    }
  }

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = (cards ?? []).filter((c) => {
      if (jenis !== "all" && c.type !== jenis) return false;
      if (conf !== "all" && c.confidence !== conf) return false;
      if (needle && !`${c.name} ${c.region} ${c.guardian}`.toLowerCase().includes(needle)) return false;
      return true;
    });
    out.sort((a, b) => {
      if (sort === "price-asc") return parseId(a.price) - parseId(b.price);
      if (sort === "price-desc") return parseId(b.price) - parseId(a.price);
      return parseId(b.tco2e) - parseId(a.tco2e);
    });
    return out;
  }, [cards, q, jenis, conf, sort]);

  const totalTco2e = visible.reduce((s, c) => s + parseId(c.tco2e), 0);

  const markers: Marker[] = visible
    .filter((c) => c.lng && c.lat)
    .map((p) => ({ lng: p.lng, lat: p.lat, type: p.type, name: p.name }));

  return (
    <WorkspaceShell role="buyer" padded={false}>
      {err ? (
        <div className="p-6"><ErrorState message={err} /></div>
      ) : (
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
                  Total tCO₂e Tampil
                </p>
                <p className="mt-1 font-headline text-3xl text-primary">
                  {new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(totalTco2e)}
                </p>
              </div>
              <div className="hidden h-10 w-px bg-white/10 md:block" />
              <div>
                <p className="text-xs uppercase tracking-wide text-on-surface-variant">
                  Jumlah Listing
                </p>
                <p className="mt-1 font-headline text-3xl text-secondary">{visible.length}</p>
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
          <div className="glass-panel sticky top-0 z-30 flex flex-col gap-3 border-b border-surface-container-high p-6">
            <div className="relative">
              <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari proyek, lokasi, atau guardian…"
                className="w-full rounded-lg border border-outline-variant bg-surface-container py-2.5 pl-10 pr-4 text-sm text-on-surface transition-colors placeholder:text-on-surface-variant focus:border-secondary focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {/* Jenis */}
              {([["all", "Semua"], ["konservasi", "Konservasi"], ["restorasi", "Restorasi"]] as [Jenis, string][]).map(([k, l]) => (
                <button
                  key={k}
                  onClick={() => setJenis(k)}
                  className={`rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                    jenis === k ? "border-secondary bg-secondary/15 text-secondary" : "border-outline-variant bg-surface-container text-on-surface-variant hover:border-secondary/50"
                  }`}
                >
                  {l}
                </button>
              ))}
              <div className="mx-1 h-5 w-px bg-outline-variant" />
              {/* Keyakinan */}
              {([["all", "Semua"], ["high", "Tinggi"], ["standard", "Standar"]] as [Conf, string][]).map(([k, l]) => (
                <button
                  key={k}
                  onClick={() => setConf(k)}
                  className={`rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                    conf === k ? "border-primary bg-primary/15 text-primary" : "border-outline-variant bg-surface-container text-on-surface-variant hover:border-primary/50"
                  }`}
                >
                  {l}
                </button>
              ))}
              <div className="min-w-[40px] flex-1" />
              <div className="flex items-center gap-2">
                <Icon name="sort" className="text-[16px] text-on-surface-variant" />
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as Sort)}
                  className="rounded-lg border border-outline-variant bg-surface-container px-2 py-1.5 text-xs text-on-surface focus:border-secondary focus:outline-none"
                >
                  {SORTS.map((s) => (
                    <option key={s.key} value={s.key} className="bg-surface-container">{s.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="scrollbar-hide flex flex-1 flex-col gap-6 overflow-y-auto p-6 pb-16">
            {msg && (
              <div className="rounded-lg border border-cyan/30 bg-cyan/10 px-4 py-3 text-sm text-cyan">
                {msg}
              </div>
            )}
            {cards === null && (
              <>
                {[0, 1, 2].map((i) => <Skeleton key={i} className="h-80" />)}
              </>
            )}
            {cards !== null && visible.length === 0 && (
              <div className="rounded-xl border border-dashed border-outline-variant py-16 text-center text-sm text-on-surface-variant">
                Tidak ada listing yang cocok dengan filter.
              </div>
            )}
            {cards !== null && (
              <Stagger className="flex flex-col gap-6">
                {visible.map((p) => (
                  <StaggerItem key={p.serial ?? p.name}>
                    <ListingCard p={p} onBuy={buy} busy={busy === p.serial} />
                  </StaggerItem>
                ))}
              </Stagger>
            )}
          </div>
        </section>
      </div>
      )}
    </WorkspaceShell>
  );
}
