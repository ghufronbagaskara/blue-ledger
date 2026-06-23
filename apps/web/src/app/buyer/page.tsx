"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";
import { api } from "@/lib/api";
import type { Marker } from "@/components/market-map";

/* Ported from Stitch scr_impact (buyer/corporate ESG portal). ponytail: mock
   portfolio — wire to /orders + /certificates when checkout/registry land.
   Area chart is faux SVG; swap for Recharts with the real impact series. */

const MarketMap = dynamic(() => import("@/components/market-map").then((m) => m.MarketMap), {
  ssr: false,
});

const KPIS: { label: string; icon: string; value: string; gold?: boolean; unit?: string; foot?: string }[] = [
  { label: "Total tCO₂e di-offset", icon: "eco", value: "124,5K", gold: true, foot: "+12.5% YoY" },
  { label: "Area Terlindungi", icon: "landscape", value: "45.000", unit: "Hektar" },
  { label: "Nilai Kontribusi", icon: "payments", value: "Rp 12,5", unit: "Miliar" },
  { label: "Proyek Didukung", icon: "account_tree", value: "8", unit: "Proyek Aktif" },
];

const MARKERS: Marker[] = [
  { lng: 101.4, lat: -0.5, type: "restorasi", name: "Sumatra" },
  { lng: 100.3, lat: 0.5, type: "konservasi", name: "Sumatra" },
  { lng: 113.9, lat: -1.2, type: "restorasi", name: "Kalimantan" },
  { lng: 116.0, lat: 0.8, type: "konservasi", name: "Kalimantan" },
];

const CERTS = [
  {
    serial: "VCU-1029-2026-A", project: "Rimba Raya Biodiversity", vol: "15.000",
    status: "Retired", sdgs: [["13", "#4C9F38"], ["15", "#56C02B"]],
  },
  {
    serial: "VCU-8821-2026-B", project: "Katingan Peatland Restoration", vol: "42.500",
    status: "Pending", sdgs: [["13", "#4C9F38"], ["14", "#0A97D9"]],
  },
  {
    serial: "VCU-3411-2026-C", project: "Sumatra Mangrove Blue Carbon", vol: "8.200",
    status: "Retired", sdgs: [["13", "#4C9F38"], ["14", "#0A97D9"], ["1", "#C5192D"]],
  },
];

type Impact = { tco2e_offset: number; area_ha: number; contribution_value: number; projects_supported: number };

export default function ImpactDashboard() {
  const [impact, setImpact] = useState<Impact | null>(null);

  useEffect(() => {
    api("/buyer/impact").then(setImpact).catch(() => {});
  }, []);

  const kpiData: typeof KPIS = impact
    ? [
        { label: "Total tCO₂e di-offset", icon: "eco", gold: true, value: impact.tco2e_offset.toLocaleString("id-ID"), foot: "real-time dari registry" },
        { label: "Area Terlindungi", icon: "landscape", value: impact.area_ha.toLocaleString("id-ID"), unit: "Hektar" },
        { label: "Nilai Kontribusi", icon: "payments", value: `Rp ${(impact.contribution_value / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })}`, unit: "Juta" },
        { label: "Proyek Didukung", icon: "account_tree", value: String(impact.projects_supported), unit: "Proyek" },
      ]
    : KPIS;

  return (
    <WorkspaceShell role="buyer">
      <div className="mb-8">
        <h2 className="mb-2 font-headline text-3xl font-bold text-on-surface">
          Offset Portfolio Dashboard
        </h2>
        <p className="text-on-surface-variant">
          Overview dampak lingkungan dan kontribusi ESG perusahaan Anda.
        </p>
      </div>

      {/* KPI cards */}
      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {kpiData.map((k) => (
          <div
            key={k.label}
            className={`group relative overflow-hidden rounded-xl border bg-surface-container-high p-6 transition-colors ${
              k.gold ? "border-primary/30" : "border-outline-variant hover:border-secondary/50"
            }`}
          >
            {k.gold && (
              <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-primary/10 blur-2xl transition-all group-hover:bg-primary/20" />
            )}
            <div className="relative z-10 mb-4 flex items-center justify-between">
              <h3 className="text-sm text-on-surface-variant">{k.label}</h3>
              <Icon
                name={k.icon}
                className={`rounded-lg p-2 ${k.gold ? "bg-primary/10 text-primary" : "bg-secondary/10 text-secondary"}`}
              />
            </div>
            <div className="relative z-10">
              <span
                className={`font-headline font-black tracking-tight ${k.gold ? "text-4xl text-primary" : "text-3xl text-on-surface"}`}
              >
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
        ))}
      </div>

      {/* Chart + map */}
      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-outline-variant bg-surface-container-high p-6 lg:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <h3 className="font-headline text-lg font-bold text-on-surface">
              Akumulasi Dampak (tCO₂e)
            </h3>
            <div className="flex gap-2">
              <button className="rounded-full border border-outline-variant bg-surface px-3 py-1 text-xs text-on-surface-variant transition-colors hover:text-on-surface">
                1Y
              </button>
              <button className="rounded-full border border-secondary/50 bg-secondary/20 px-3 py-1 text-xs font-medium text-secondary">
                ALL
              </button>
            </div>
          </div>
          <div className="glow-area relative flex h-64 w-full items-end rounded-lg pt-4">
            <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
              <defs>
                <linearGradient id="cyanGrad" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0,80 Q10,75 20,80 T40,60 T60,50 T80,20 T100,10 L100,100 L0,100 Z"
                fill="url(#cyanGrad)"
                opacity="0.3"
              />
              <path
                className="glow-line"
                d="M0,80 Q10,75 20,80 T40,60 T60,50 T80,20 T100,10"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <div className="absolute bottom-0 left-0 mt-2 flex w-full justify-between border-t border-outline-variant pt-2 text-[10px] text-on-surface-variant">
              {["2022", "2023", "2024", "2025", "2026"].map((y) => <span key={y}>{y}</span>)}
            </div>
          </div>
        </div>

        {/* Location map */}
        <div className="flex flex-col rounded-xl border border-outline-variant bg-surface-container-high p-6">
          <h3 className="mb-4 font-headline text-lg font-bold text-on-surface">Lokasi Proyek</h3>
          <div className="relative flex-1 overflow-hidden rounded-lg border border-outline-variant/50 bg-surface">
            <MarketMap markers={MARKERS} />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface-container-high via-transparent to-transparent" />
          </div>
          <div className="mt-4 flex flex-col gap-2">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-on-surface-variant">
                <span className="h-2 w-2 rounded-full bg-secondary" /> Sumatra
              </span>
              <span className="font-bold text-on-surface">3 Proyek</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-on-surface-variant">
                <span className="h-2 w-2 rounded-full bg-secondary opacity-50" /> Kalimantan
              </span>
              <span className="font-bold text-on-surface">5 Proyek</span>
            </div>
          </div>
        </div>
      </div>

      {/* Certificates table */}
      <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-high">
        <div className="flex items-center justify-between border-b border-outline-variant p-6">
          <h3 className="font-headline text-lg font-bold text-on-surface">
            Daftar Sertifikat &amp; Retirement
          </h3>
          <button className="flex items-center gap-1 text-sm font-medium text-primary transition-colors hover:opacity-80">
            Lihat Semua <Icon name="arrow_forward" className="text-sm" />
          </button>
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
              {CERTS.map((c) => (
                <tr key={c.serial} className="transition-colors hover:bg-surface/50">
                  <td className="px-6 py-4 font-mono text-xs text-on-surface-variant">{c.serial}</td>
                  <td className="px-6 py-4 font-medium">{c.project}</td>
                  <td className="px-6 py-4">{c.vol}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        c.status === "Retired"
                          ? "border border-primary/20 bg-primary/10 text-primary"
                          : "border border-outline-variant bg-surface-container-high text-on-surface-variant"
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      {c.sdgs.map(([n, color]) => (
                        <span
                          key={n}
                          title={`SDG ${n}`}
                          className="flex h-6 w-6 items-center justify-center rounded text-[10px] font-bold text-white"
                          style={{ backgroundColor: color }}
                        >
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
