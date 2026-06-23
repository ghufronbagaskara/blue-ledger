import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";

/* Ported from Stitch scr_commdash. ponytail: mock data — wire to /me +
   /projects + /payouts when those endpoints land. Faux SVG area chart kept
   (no chart lib yet); swap for Recharts when revenue series is real. */

const KPIS = [
  {
    label: "Pendapatan bulan ini", icon: "account_balance_wallet", accent: "primary",
    prefix: "Rp", value: "4.500.000",
    foot: { icon: "trending_up", text: "+12.5% dari bulan lalu", cls: "text-emerald-400" },
  },
  {
    label: "Pending payout", icon: "schedule", accent: "none",
    prefix: "Rp", value: "1.200.000",
    foot: { text: "Menunggu validasi MRV", cls: "text-slate-500" },
  },
  {
    label: "Total tCO₂e terbit", icon: "co2", accent: "cyan",
    suffix: "ton", value: "48.210", progress: 65,
  },
  {
    label: "Luas terpantau", icon: "satellite_alt", accent: "none",
    suffix: "ha", value: "12.400",
    foot: { icon: "warning", text: "4% area butuh perhatian", cls: "text-rose-400" },
  },
] as const;

const PROJECTS = [
  { name: "Teluk Benoa", meta: "Mangrove • 2.450 ha", icon: "forest", tone: "emerald", status: "Sehat", note: "98% Data Valid" },
  { name: "Pesisir Berau", meta: "Gambut • 5.120 ha", icon: "water_drop", tone: "amber", status: "Perhatian", note: "Satelit delay" },
  { name: "Langkat Timur", meta: "Agroforestri • 1.200 ha", icon: "grass", tone: "emerald", status: "Sehat", note: "Data sinkron" },
];

const TASKS = [
  { title: "Update foto lapangan (Berau)", right: "Sisa 2 hari", rightCls: "text-slate-400", pct: 40, bar: "from-amber-500 to-amber-300", note: "4/10 Titik difoto" },
  { title: "Validasi data satelit (Benoa)", right: "Prioritas", rightCls: "text-cyan-400 font-medium", pct: 15, bar: "from-rose-500 to-rose-400", note: "Menunggu tim MRV" },
  { title: "Laporan Kuartalan Q3", right: "Selesai", rightCls: "text-slate-400", pct: 100, bar: "from-emerald-500 to-emerald-500", note: "" },
];

const FEATURED_IMG =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuBSqgL7vhIv5Oec26QGqYE9QfmaopjJv3I-eB-Ox7IVN7Px3wlWL8uSfOfWmwjXbRar6AfGaxS2ylftZVYQZK7RcPhlS3GWd2vGqCVW1DyFgfaMj0GjWBNj5qHP5YRWnijY7hqIEAs-oyjMrZWXHoA7_Eu4O93PoOfs5y_yrfkehqF1xMhE2StYhYJEUdrrnR7UxAF-IQZ1nbQImpt18FLWKJGnRmZNnT30cvrxyJxsIr_tGV6r9CfFTbpXI7QU056j2QVzDnaVC2Z-";

const TONE: Record<string, string> = {
  emerald: "bg-emerald-900/30 text-emerald-400 border-emerald-800/50",
  amber: "bg-amber-900/30 text-amber-400 border-amber-800/50",
};
const BADGE: Record<string, string> = {
  Sehat: "bg-emerald-900/40 text-emerald-400 border-emerald-800/50",
  Perhatian: "bg-amber-900/40 text-amber-400 border-amber-800/50",
};

export default function CommunityDashboard() {
  return (
    <WorkspaceShell role="community">
      {/* Greeting */}
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h2 className="flex items-center gap-3 font-headline text-3xl font-bold text-slate-100">
            Halo, Pak Hasan
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-800/50 bg-emerald-900/40 px-2.5 py-1 text-xs font-semibold text-emerald-400">
              <Icon name="verified" className="text-[14px]" /> Verified
            </span>
          </h2>
          <p className="mt-1 text-muted">Pokmaswas Segara Hijau</p>
        </div>
        <div className="text-right">
          <p className="text-sm text-slate-500">Update Terakhir</p>
          <p className="text-sm font-medium text-slate-300">Hari ini, 09:42 WITA</p>
        </div>
      </div>

      {/* Alert banner */}
      <div className="mb-8 flex items-start gap-4 rounded-xl border border-rose-900/50 bg-rose-950/30 p-4 shadow-lg backdrop-blur-sm">
        <div className="rounded-lg bg-rose-900/40 p-2 text-rose-400">
          <Icon name="warning" />
        </div>
        <div className="flex-1">
          <h3 className="mb-1 font-headline font-semibold text-rose-300">
            Waspada: Penurunan tutupan 4% terdeteksi
          </h3>
          <p className="text-sm text-rose-200/70">
            Satelit mendeteksi anomali di Blok Utara (Koordinat: 8°45′S 115°13′E). Harap segera
            tugaskan tim lapangan untuk verifikasi.
          </p>
        </div>
        <button className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-md transition-colors hover:bg-rose-500">
          Lihat Peta
        </button>
      </div>

      {/* KPI bento row */}
      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {KPIS.map((k) => (
          <div
            key={k.label}
            className={`glass-panel group relative overflow-hidden rounded-2xl p-6 ${
              k.accent === "primary" ? "border-l-4 border-primary" : k.accent === "cyan" ? "border-l-4 border-cyan/50" : ""
            }`}
          >
            {k.accent !== "none" && (
              <div
                className={`absolute -right-4 -top-4 h-24 w-24 rounded-full blur-xl transition-all duration-500 ${
                  k.accent === "primary" ? "bg-amber-500/10 group-hover:bg-amber-500/20" : "bg-cyan-500/10 group-hover:bg-cyan-500/20"
                }`}
              />
            )}
            <div className="mb-4 flex items-start justify-between">
              <h4 className="text-sm text-slate-400">{k.label}</h4>
              <Icon
                name={k.icon}
                className={
                  k.accent === "primary" ? "text-primary opacity-80" : k.accent === "cyan" ? "text-cyan opacity-80" : "text-slate-500"
                }
              />
            </div>
            <div className="flex items-baseline gap-1">
              {"prefix" in k && k.prefix && (
                <span className={`font-headline text-xl ${k.accent === "primary" ? "text-primary/70" : "text-slate-400"}`}>
                  {k.prefix}
                </span>
              )}
              <span
                className={`font-headline text-3xl font-bold ${
                  k.accent === "primary" ? "text-primary" : k.accent === "cyan" ? "text-cyan" : "text-slate-200"
                }`}
              >
                {k.value}
              </span>
              {"suffix" in k && k.suffix && (
                <span className="font-headline text-sm text-slate-400">{k.suffix}</span>
              )}
            </div>
            {"progress" in k && k.progress ? (
              <div className="mt-4 h-1.5 w-full rounded-full bg-slate-800">
                <div className="h-1.5 rounded-full bg-cyan" style={{ width: `${k.progress}%` }} />
              </div>
            ) : "foot" in k && k.foot ? (
              <div className={`mt-4 flex items-center gap-1 text-xs ${k.foot.cls}`}>
                {"icon" in k.foot && k.foot.icon && <Icon name={k.foot.icon} className="text-[14px]" />}
                <span>{k.foot.text}</span>
              </div>
            ) : null}
          </div>
        ))}
      </div>

      {/* Chart + featured project */}
      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="glass-panel flex min-h-[400px] flex-col rounded-3xl p-6 lg:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3 className="font-headline text-lg font-semibold text-slate-200">
                Tren Pendapatan &amp; Kredit
              </h3>
              <p className="text-sm text-slate-500">Akumulasi Q1 – Q3 2026</p>
            </div>
            <div className="flex gap-2">
              <button className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-700">
                Bulan
              </button>
              <button className="rounded-lg border border-cyan-800/50 bg-cyan-900/30 px-3 py-1.5 text-xs font-medium text-cyan-400 transition">
                Kuartal
              </button>
            </div>
          </div>
          <div className="relative flex w-full flex-1 items-end pt-4">
            <div className="absolute bottom-8 left-0 top-4 flex flex-col justify-between font-mono text-xs text-slate-600">
              {["10M", "7.5M", "5M", "2.5M", "0"].map((y) => <span key={y}>{y}</span>)}
            </div>
            <div className="absolute bottom-8 left-8 right-0 top-4 flex flex-col justify-between">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className={`w-full border-b ${i === 4 ? "border-slate-800" : "border-slate-800/50"}`} />
              ))}
            </div>
            <div className="relative z-10 ml-8 h-[85%] w-full">
              <svg className="h-full w-full drop-shadow-2xl" preserveAspectRatio="none" viewBox="0 0 100 50">
                <defs>
                  <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d="M0,50 L0,40 L10,35 L20,38 L30,25 L40,28 L50,15 L60,20 L70,10 L80,12 L90,5 L100,2 L100,50 Z" fill="url(#chartGradient)" />
                <path d="M0,40 L10,35 L20,38 L30,25 L40,28 L50,15 L60,20 L70,10 L80,12 L90,5 L100,2" fill="none" stroke="#38bdf8" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
                <circle className="animate-pulse" cx="90" cy="5" fill="#38bdf8" r="1.5" />
              </svg>
            </div>
            <div className="absolute bottom-0 left-8 right-0 flex justify-between px-2 text-xs text-slate-500">
              {["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Ags", "Sep"].map((m) => <span key={m}>{m}</span>)}
            </div>
          </div>
        </div>

        {/* Featured project */}
        <div className="glass-panel group relative flex flex-col overflow-hidden rounded-3xl">
          <div className="relative h-48 w-full">
            <div
              className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
              style={{ backgroundImage: `url('${FEATURED_IMG}')` }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />
            <div className="absolute right-4 top-4 flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/20 px-2.5 py-1 text-xs font-medium text-emerald-300 shadow-lg backdrop-blur-md">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> Sehat
            </div>
          </div>
          <div className="relative z-10 -mt-10 flex flex-1 flex-col bg-gradient-to-b from-transparent to-slate-900/90 p-6">
            <h3 className="mb-1 font-headline text-xl font-bold text-white drop-shadow-md">
              Restorasi Teluk Benoa
            </h3>
            <p className="mb-4 flex items-center gap-1 text-xs text-slate-300">
              <Icon name="location_on" className="text-[14px]" /> Bali, Indonesia
            </p>
            <div className="mb-4 mt-auto grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-700/50 bg-slate-800/50 p-3">
                <p className="mb-1 text-xs text-slate-400">Luas Area</p>
                <p className="text-sm font-semibold text-slate-200">2.450 ha</p>
              </div>
              <div className="rounded-xl border border-slate-700/50 bg-slate-800/50 p-3">
                <p className="mb-1 text-xs text-slate-400">Karbon Diserap</p>
                <p className="text-sm font-semibold text-cyan-300">12.4k ton</p>
              </div>
            </div>
            <Link
              href="/community/projects"
              className="w-full rounded-xl border border-slate-600 bg-slate-800 py-2.5 text-center text-sm font-medium text-white transition-colors hover:bg-slate-700"
            >
              Detail Proyek
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom lists */}
      <div className="grid grid-cols-1 gap-6 pb-4 lg:grid-cols-2">
        {/* Active projects */}
        <div className="glass-panel rounded-2xl p-6">
          <div className="mb-6 flex items-center justify-between">
            <h3 className="font-headline text-lg font-semibold text-slate-200">Proyek Aktif</h3>
            <Link href="/community/projects" className="text-xs text-cyan-400 transition-colors hover:text-cyan-300">
              Lihat Semua
            </Link>
          </div>
          <div className="space-y-4">
            {PROJECTS.map((p) => (
              <div
                key={p.name}
                className="group flex cursor-pointer items-center justify-between rounded-xl border border-transparent p-3 transition-colors hover:border-slate-700/50 hover:bg-slate-800/50"
              >
                <div className="flex items-center gap-4">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg border ${TONE[p.tone]}`}>
                    <Icon name={p.icon} />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-slate-200 transition-colors group-hover:text-white">
                      {p.name}
                    </h4>
                    <p className="text-xs text-slate-500">{p.meta}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-medium ${BADGE[p.status]}`}>
                    {p.status}
                  </span>
                  <p className="mt-1 text-xs text-slate-400">{p.note}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Missions */}
        <div className="glass-panel relative overflow-hidden rounded-2xl p-6">
          <div className="pointer-events-none absolute right-0 top-0 h-32 w-32 rounded-bl-full bg-indigo-500/5" />
          <div className="relative z-10 mb-6 flex items-center justify-between">
            <div>
              <h3 className="font-headline text-lg font-semibold text-slate-200">Misi &amp; Tugas</h3>
              <p className="text-xs text-slate-500">Bulan ini</p>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-indigo-800/50 bg-indigo-900/30 text-sm font-bold text-indigo-300">
              3
            </div>
          </div>
          <div className="relative z-10 space-y-5">
            {TASKS.map((t) => (
              <div key={t.title}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="font-medium text-slate-300">{t.title}</span>
                  <span className={`text-xs ${t.rightCls}`}>{t.right}</span>
                </div>
                <div className="h-2 w-full rounded-full border border-slate-700/50 bg-slate-800">
                  <div className={`h-2 rounded-full bg-gradient-to-r ${t.bar}`} style={{ width: `${t.pct}%` }} />
                </div>
                {t.note && <p className="mt-1 text-right text-[10px] text-slate-500">{t.note}</p>}
              </div>
            ))}
          </div>
          <button className="mt-6 w-full rounded-xl border border-dashed border-slate-700 bg-slate-800/50 py-2 text-sm font-medium text-cyan-400 transition-colors hover:bg-slate-800">
            + Tambah Tugas Baru
          </button>
        </div>
      </div>
    </WorkspaceShell>
  );
}
