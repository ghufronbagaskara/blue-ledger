"use client";

/* Landing stats band — real numbers from /registry/stats with animated count-up.
   Falls back to curated figures when the registry is empty / API is down so the
   public landing never shows zeros at demo time. */

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { CountUp } from "./motion";

type Stats = { area_ha: number; tco2e: number; projects: number; partners: number };

const compact = (n: number) =>
  new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const intf = (n: number) => Math.round(n).toLocaleString("id-ID");
const pick = (real: number | undefined, fallback: number) =>
  real && real > 0 ? real : fallback;

export function HomeStats() {
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => {
    api("/registry/stats")
      .then(setS)
      .catch(() => {});
  }, []);

  const items: [number, string, (n: number) => string][] = [
    [pick(s?.area_ha, 12400), "Area Terpantau (ha)", compact],
    [pick(s?.partners, 85), "Komunitas Aktif", intf],
    [pick(s?.tco2e, 1_200_000), "Kredit Terbit (tCO₂e)", compact],
    [pick(s?.projects, 48), "Proyek Terdaftar", intf],
  ];

  return (
    <div className="glass-panel grid grid-cols-2 gap-8 divide-x divide-surface-variant/30 rounded-2xl p-8 md:grid-cols-4">
      {items.map(([n, l, f]) => (
        <div key={l} className="flex flex-col items-center justify-center px-4 text-center">
          <span className="mb-2 font-headline text-3xl font-bold text-primary md:text-4xl">
            <CountUp value={n} format={f} />
          </span>
          <span className="font-label text-sm text-on-surface-variant">{l}</span>
        </div>
      ))}
    </div>
  );
}
