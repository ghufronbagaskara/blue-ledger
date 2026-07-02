"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";
import { AreaTrend } from "@/components/charts";
import { CountUp, Stagger, StaggerItem } from "@/components/motion";
import { ErrorState, Skeleton } from "@/components/states";
import { api } from "@/lib/api";
import type { Marker } from "@/components/market-map";

/* Buyer impact dashboard. KPIs and chart come from /buyer/impact +
   /buyer/certificates; empty purchases render an actionable empty state. */

const MarketMap = dynamic(() => import("@/components/market-map").then((m) => m.MarketMap), {
  ssr: false,
});

const MARKERS: Marker[] = [
  { lng: 101.4, lat: -0.5, type: "restorasi", name: "Sumatra" },
  { lng: 100.3, lat: 0.5, type: "konservasi", name: "Sumatra" },
  { lng: 113.9, lat: -1.2, type: "restorasi", name: "Kalimantan" },
  { lng: 116.0, lat: 0.8, type: "konservasi", name: "Kalimantan" },
];

const SDG_DEFAULT: [string, string][] = [["13", "#4C9F38"], ["14", "#0A97D9"]];

type Impact = { tco2e_offset: number; area_ha: number; contribution_value: number; projects_supported: number };
type Cert = { serial: string; project: string; quantity: number; status: string; created_at: string };
type Order = { id: string; total: number; status: string; payment_ref: string | null; items: number; projects: string; created_at: string };

const intf = (n: number) => Math.round(n).toLocaleString("id-ID");
const oneDec = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 1 });
const monthLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { month: "short", year: "2-digit" });

export default function ImpactDashboard() {
  const [impact, setImpact] = useState<Impact | null>(null);
  const [certs, setCerts] = useState<Cert[] | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [err, setErr] = useState("");
  const [range, setRange] = useState<"1Y" | "ALL">("ALL");

  useEffect(() => {
    Promise.all([api("/buyer/impact"), api("/buyer/certificates"), api("/buyer/orders")])
      .then(([i, c, o]) => {
        setImpact(i);
        setCerts(c);
        setOrders(o);
      })
      .catch((e) => setErr(e instanceof Error ? e.message : "Gagal memuat dashboard buyer"));
  }, []);

  const kpiData = impact ? [
        { label: "Total tCO₂e di-offset", icon: "eco", gold: true, foot: "real-time dari registry",
          value: <CountUp value={impact.tco2e_offset} format={intf} /> },
        { label: "Area Terlindungi", icon: "landscape", unit: "Hektar",
          value: <CountUp value={impact.area_ha} format={intf} /> },
        { label: "Nilai Kontribusi", icon: "payments", unit: "Juta",
          value: <>Rp <CountUp value={impact.contribution_value / 1e6} format={oneDec} /></> },
        { label: "Proyek Didukung", icon: "account_tree", unit: "Proyek",
          value: <CountUp value={impact.projects_supported} format={intf} /> },
      ] : [];

  const series = useMemo(() => {
    if (!certs || !certs.length) return [];
    const sorted = [...certs].sort((a, b) => a.created_at.localeCompare(b.created_at));
    let cum = 0;
    const pts = sorted.map((c) => {
      cum += c.quantity;
      return { date: monthLabel(c.created_at), value: Math.round(cum) };
    });
    return range === "1Y" ? pts.slice(-12) : pts;
  }, [certs, range]);

  const certRows = certs?.map((c) => ({
        serial: c.serial, project: c.project, vol: intf(c.quantity),
        status: c.status === "retired" ? "Retired" : "Aktif",
      })) ?? [];

  if (err) return <WorkspaceShell role="buyer"><ErrorState message={err} /></WorkspaceShell>;

  return (
    <WorkspaceShell role="buyer">
      <div className="mb-8">
        <h2 className="mb-2 font-headline text-3xl font-bold text-on-surface">Offset Portfolio Dashboard</h2>
        <p className="text-on-surface-variant">Overview dampak lingkungan dan kontribusi ESG perusahaan Anda.</p>
      </div>

      {/* KPI cards */}
      <Stagger className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {!impact
          ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-36" />)
          : kpiData.map((k) => (
          <StaggerItem key={k.label}>
          <div
            className={`group relative overflow-hidden rounded-xl border bg-surface-container-high p-6 transition-colors ${
              k.gold ? "border-primary/30" : "border-outline-variant hover:border-secondary/50"
            }`}
          >
            {k.gold && (
              <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-primary/10 blur-2xl transition-all group-hover:bg-primary/20" />
            )}
            <div className="relative z-10 mb-4 flex items-center justify-between">
              <h3 className="text-sm text-on-surface-variant">{k.label}</h3>
              <Icon name={k.icon} className={`rounded-lg p-2 ${k.gold ? "bg-primary/10 text-primary" : "bg-secondary/10 text-secondary"}`} />
            </div>
            <div className="relative z-10">
              <span className={`font-headline font-black tracking-tight ${k.gold ? "text-4xl text-primary" : "text-3xl text-on-surface"}`}>
                {k.value}
              </span>
              {k.unit && <span className="ml-1 text-lg font-normal text-on-surface-variant">{k.unit}</span>}
              {k.foot && (
                <p className="mt-2 flex items-center gap-1 text-xs text-emerald-400">
                  <Icon name="trending_up" className="text-[14px]" /> {k.foot}
                </p>
              )}
            </div>
          </div>
          </StaggerItem>
        ))}
      </Stagger>

      {/* Chart + map */}
      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-outline-variant bg-surface-container-high p-6 lg:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <h3 className="font-headline text-lg font-bold text-on-surface">Akumulasi Dampak (tCO₂e)</h3>
            <div className="flex gap-2">
              {(["1Y", "ALL"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                    range === r
                      ? "border-secondary/50 bg-secondary/20 font-medium text-secondary"
                      : "border-outline-variant bg-surface text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          {certs === null ? (
            <Skeleton className="h-64 w-full" />
          ) : series.length === 0 ? (
            <div className="flex min-h-64 items-center justify-center rounded-xl border border-dashed border-outline-variant text-center text-sm text-on-surface-variant">
              Belum ada offset. Beli kredit di marketplace untuk mengisi grafik dampak.
            </div>
          ) : (
            <AreaTrend data={series} x="date" y="value" color="#38bdf8" height={256} unit="tCO₂e" yTickFormatter={(v) => new Intl.NumberFormat("en", { notation: "compact" }).format(v)} />
          )}
        </div>

        {/* Location map */}
        <div className="flex flex-col rounded-xl border border-outline-variant bg-surface-container-high p-6">
          <h3 className="mb-4 font-headline text-lg font-bold text-on-surface">Lokasi Proyek</h3>
          <div className="relative flex-1 overflow-hidden rounded-lg border border-outline-variant/50 bg-surface">
            <MarketMap markers={MARKERS} />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface-container-high via-transparent to-transparent" />
          </div>
        </div>
      </div>

      <div className="mb-8 overflow-hidden rounded-xl border border-outline-variant bg-surface-container-high">
        <div className="flex items-center justify-between border-b border-outline-variant p-6">
          <h3 className="font-headline text-lg font-bold text-on-surface">Aktivitas Transaksi</h3>
          <Link href="/buyer/marketplace" className="text-sm font-medium text-primary hover:opacity-80">
            Buka Marketplace
          </Link>
        </div>
        <div className="divide-y divide-outline-variant/50">
          {orders === null ? (
            <div className="p-6"><Skeleton className="h-20" /></div>
          ) : orders.length === 0 ? (
            <div className="p-6 text-sm text-on-surface-variant">Belum ada transaksi.</div>
          ) : (
            orders.slice(0, 5).map((o) => {
              const tone =
                o.status === "paid" ? "border-cyan/20 bg-cyan/10 text-cyan" :
                o.status === "pending" ? "border-amber-500/20 bg-amber-500/10 text-amber-300" :
                "border-rose-500/20 bg-rose-500/10 text-rose-300";
              return (
                <div key={o.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-sm font-medium text-on-surface">{o.projects}</p>
                    <p className="mt-1 font-mono text-xs text-on-surface-variant">{o.payment_ref ?? o.id.slice(0, 8)} · {o.items} item</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-on-surface">Rp {Number(o.total).toLocaleString("id-ID")}</span>
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs capitalize ${tone}`}>{o.status}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Certificates table */}
      <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-high">
        <div className="flex items-center justify-between border-b border-outline-variant p-6">
          <h3 className="font-headline text-lg font-bold text-on-surface">Daftar Sertifikat &amp; Retirement</h3>
          <Link href="/buyer/certificates" className="flex items-center gap-1 text-sm font-medium text-primary transition-colors hover:opacity-80">
            Lihat Semua <Icon name="arrow_forward" className="text-sm" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-outline-variant bg-surface text-xs uppercase tracking-wider text-on-surface-variant">
              <tr>
                {["No. Serial", "Proyek", "Volume (tCO₂e)", "Status", "SDG Impact"].map((h) => (
                  <th key={h} className="px-6 py-4 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant text-on-surface">
              {certs === null
                ? Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i}><td colSpan={5} className="px-6 py-4"><Skeleton className="h-5 w-full" /></td></tr>
                  ))
                : certRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-sm text-on-surface-variant">
                        Belum ada sertifikat. Checkout kredit pertama dari marketplace.
                      </td>
                    </tr>
                  )
                : certRows.map((c) => (
                    <tr key={c.serial} className="transition-colors hover:bg-surface/50">
                      <td className="px-6 py-4 font-mono text-xs text-on-surface-variant">{c.serial}</td>
                      <td className="px-6 py-4 font-medium">{c.project}</td>
                      <td className="px-6 py-4">{c.vol}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          c.status === "Retired" ? "border border-primary/20 bg-primary/10 text-primary" : "border border-secondary/20 bg-secondary/10 text-secondary"
                        }`}>
                          {c.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          {SDG_DEFAULT.map(([n, color]) => (
                            <span key={n} title={`SDG ${n}`} className="flex h-6 w-6 items-center justify-center rounded text-[10px] font-bold text-white" style={{ backgroundColor: color }}>
                              {n}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      </div>
    </WorkspaceShell>
  );
}
