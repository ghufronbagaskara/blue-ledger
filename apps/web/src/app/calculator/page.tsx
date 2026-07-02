"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import { CountUp, FadeIn, Stagger, StaggerItem } from "@/components/motion";
import { getRole } from "@/lib/auth";

/* Phase 5 Kalkulator Jejak Karbon — public, client-side. Result routes into the
   real marketplace checkout (buyer) or login. ponytail: emission factors are
   Indonesia-ish tunables, not a full LCA; the offset path reuses Phase 4. */

const FACTORS = {
  listrik: 0.85, // kg CO2 / kWh (grid Jawa-Bali)
  mobil: 0.18, // kg / km
  motor: 0.08, // kg / km
  terbang: 90, // kg / jam
};
const DIET = [
  { key: "omnivora", label: "Omnivora", kg: 1500, icon: "lunch_dining" },
  { key: "pescatarian", label: "Pescatarian", kg: 1200, icon: "set_meal" },
  { key: "vegetarian", label: "Vegetarian", kg: 1000, icon: "eco" },
  { key: "vegan", label: "Vegan", kg: 700, icon: "spa" },
];
const MANGROVE_KG_PER_YR = 12.3; // ~serapan 1 pohon mangrove dewasa / tahun

function Field({ label, unit, value, onChange, max }: {
  label: string; unit: string; value: number; onChange: (n: number) => void; max: number;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="text-on-surface-variant">{label}</span>
        <span className="font-mono text-on-surface">
          {value.toLocaleString("id-ID")} <span className="text-on-surface-variant">{unit}</span>
        </span>
      </div>
      <input
        type="range" min={0} max={max} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-primary"
      />
    </div>
  );
}

export default function Calculator() {
  const router = useRouter();
  const [listrik, setListrik] = useState(250);
  const [mobil, setMobil] = useState(100);
  const [motor, setMotor] = useState(50);
  const [terbang, setTerbang] = useState(4);
  const [diet, setDiet] = useState("omnivora");

  const parts = useMemo(() => {
    const dietKg = DIET.find((d) => d.key === diet)?.kg ?? 1500;
    return [
      { label: "Listrik", icon: "bolt", kg: listrik * 12 * FACTORS.listrik },
      { label: "Mobil", icon: "directions_car", kg: mobil * 52 * FACTORS.mobil },
      { label: "Motor", icon: "two_wheeler", kg: motor * 52 * FACTORS.motor },
      { label: "Penerbangan", icon: "flight", kg: terbang * FACTORS.terbang },
      { label: "Pola makan", icon: "restaurant", kg: dietKg },
    ];
  }, [listrik, mobil, motor, terbang, diet]);

  const totalKg = parts.reduce((s, p) => s + p.kg, 0);
  const totalT = totalKg / 1000;
  const trees = Math.round(totalKg / MANGROVE_KG_PER_YR);
  const maxKg = Math.max(...parts.map((p) => p.kg), 1);

  function offset() {
    // ponytail: hand off to the Phase 4 checkout — buyer goes to marketplace, others log in first.
    const target = `/buyer/marketplace?offset=${totalT.toFixed(1)}`;
    router.push(getRole() === "buyer" ? target : `/login?next=${encodeURIComponent(target)}`);
  }

  return (
    <div className="min-h-dvh bg-[#050508] text-on-surface">
      <nav className="glass-panel flex items-center justify-between border-b border-white/10 px-6 py-4">
        <Link href="/" className="flex items-center gap-3">
          <Icon name="footprint" className="text-primary" />
          <span className="font-headline text-lg font-bold text-primary">Kalkulator Jejak Karbon</span>
        </Link>
        <Link href="/explorer" className="rounded-full border border-cyan/30 bg-cyan/10 px-4 py-2 text-sm text-cyan hover:bg-cyan/20">
          Explorer
        </Link>
      </nav>

      <div className="mx-auto grid max-w-6xl gap-8 p-4 md:p-6 lg:grid-cols-[1fr_0.95fr] lg:p-10">
        {/* Inputs */}
        <FadeIn className="glass-panel flex flex-col gap-6 rounded-2xl border border-white/10 p-5 md:p-6">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-cyan">Estimasi cepat</p>
            <h1 className="font-headline text-2xl font-semibold text-white md:text-3xl">Hitung emisi, langsung offset ke kredit karbon biru</h1>
          </div>
          <Field label="Listrik rumah" unit="kWh/bln" value={listrik} onChange={setListrik} max={1500} />
          <Field label="Berkendara mobil" unit="km/mgg" value={mobil} onChange={setMobil} max={1000} />
          <Field label="Berkendara motor" unit="km/mgg" value={motor} onChange={setMotor} max={700} />
          <Field label="Penerbangan" unit="jam/thn" value={terbang} onChange={setTerbang} max={60} />
          <div>
            <span className="mb-2 block text-sm text-on-surface-variant">Pola makan</span>
            <div className="grid grid-cols-2 gap-2">
              {DIET.map((d) => (
                <button
                  key={d.key}
                  onClick={() => setDiet(d.key)}
                  aria-pressed={diet === d.key}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                    diet === d.key ? "border-primary bg-primary/10 text-primary" : "border-outline-variant text-on-surface-variant hover:border-primary/50"
                  }`}
                >
                  <Icon name={d.icon} className="text-[18px]" /> {d.label}
                </button>
              ))}
            </div>
          </div>
        </FadeIn>

        {/* Result */}
        <FadeIn delay={0.08} className="glass-panel relative flex flex-col gap-6 overflow-hidden rounded-2xl border border-primary/30 p-5 md:p-6">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary to-transparent opacity-80" />
          <div>
            <p className="text-sm text-on-surface-variant">Total jejak karbon tahunan</p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-headline text-5xl font-black text-primary">
                <CountUp value={totalT} format={(n) => n.toLocaleString("id-ID", { maximumFractionDigits: 1 })} />
              </span>
              <span className="text-lg text-on-surface-variant">tCO₂e / tahun</span>
            </div>
            <p className="mt-2 flex items-center gap-1 text-sm text-cyan">
              <Icon name="forest" className="text-[16px]" /> setara{" "}
              <CountUp value={trees} format={(n) => Math.round(n).toLocaleString("id-ID")} /> pohon mangrove/tahun
            </p>
          </div>

          <Stagger className="flex flex-col gap-3">
            {parts.map((p) => (
              <StaggerItem key={p.label}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-on-surface-variant">
                    <Icon name={p.icon} className="text-[14px]" /> {p.label}
                  </span>
                  <span className="font-mono text-on-surface">{(p.kg / 1000).toFixed(2)} t</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-primary to-cyan" style={{ width: `${(p.kg / maxKg) * 100}%` }} />
                </div>
              </StaggerItem>
            ))}
          </Stagger>

          <button
            onClick={offset}
            className="mt-auto flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 font-bold text-on-primary shadow-[0_0_20px_rgba(212,175,55,0.3)] transition-all hover:-translate-y-0.5"
          >
            <Icon name="offline_bolt" /> Offset {totalT.toFixed(1)} tCO₂e sekarang
          </button>
          <p className="text-center text-[10px] text-on-surface-variant">
            Beli kredit karbon biru terverifikasi satelit untuk menetralkan jejak Anda.
          </p>
        </FadeIn>
      </div>
    </div>
  );
}
