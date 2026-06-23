import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";

/* Ported from Stitch scr_missions. ponytail: mock gamification — wire to
   /missions + /leaderboard when Phase 5 (community engagement) lands.
   Rank avatars use initials instead of external images. */

type Mission = {
  icon: string; iconCls: string; tag: string; done?: boolean;
  title: string; desc: string; pct: number; barCls: string; pctCls: string;
};
const MISSIONS: Mission[] = [
  {
    icon: "forest", iconCls: "bg-primary/15 text-primary", tag: "500 Poin",
    title: "Tanam 100 bibit", desc: "Kontribusi langsung pada restorasi area mangrove pesisir utara.",
    pct: 65, barCls: "bg-gradient-to-r from-primary to-yellow-200 shadow-[0_0_10px_rgba(212,175,55,0.5)]", pctCls: "text-primary",
  },
  {
    icon: "security", iconCls: "bg-cyan/15 text-cyan", tag: "Selesai", done: true,
    title: "Patroli mingguan", desc: "Pemantauan area konservasi untuk mencegah pembalakan liar.",
    pct: 100, barCls: "bg-cyan shadow-[0_0_10px_rgba(56,189,248,0.5)]", pctCls: "text-cyan",
  },
  {
    icon: "add_a_photo", iconCls: "bg-surface-container-high text-on-surface", tag: "150 Poin",
    title: "Unggah 10 foto ground-truth", desc: "Verifikasi data satelit dengan bukti visual dari lapangan.",
    pct: 30, barCls: "bg-primary", pctCls: "text-primary",
  },
];

const BADGES = [
  { icon: "psychiatry", label: "Pioneer Mangrove", ring: "border-primary/30", color: "text-primary", glow: "shadow-[0_0_20px_rgba(212,175,55,0.1)]" },
  { icon: "shield_with_heart", label: "Guardian Hijau", ring: "border-cyan/30", color: "text-cyan", glow: "shadow-[0_0_20px_rgba(56,189,248,0.1)]" },
  { icon: "star", label: "Top Contributor", ring: "border-outline", color: "text-on-surface-variant", glow: "" },
];

const RANKS = [
  { rank: 1, name: "Koperasi Rimba", score: "1.250 ha", initials: "KR", numCls: "text-primary", scoreCls: "text-primary", top: true },
  { rank: 2, name: "Agus S.", score: "980 ha", initials: "AS", numCls: "text-slate-400", scoreCls: "text-on-surface-variant" },
  { rank: 3, name: "Desa Karang", score: "850 ha", initials: "DK", numCls: "text-amber-600", scoreCls: "text-on-surface-variant" },
  { rank: 4, name: "Dian I.", score: "720 ha", initials: "DI", numCls: "text-on-surface-variant", scoreCls: "text-on-surface-variant" },
  { rank: 5, name: "Bumi W.", score: "690 ha", initials: "BW", numCls: "text-on-surface-variant", scoreCls: "text-on-surface-variant" },
];

export default function MissionsPage() {
  return (
    <WorkspaceShell role="community">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left: missions + badges */}
        <div className="flex flex-col gap-8 lg:col-span-2">
          <div>
            <h2 className="mb-2 font-headline text-3xl font-bold text-on-surface">Misi Aktif</h2>
            <p className="text-sm text-on-surface-variant">
              Selesaikan misi konservasi untuk meningkatkan dampak lingkungan Anda dan mendapatkan
              lencana prestise.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {MISSIONS.map((m) => (
              <div
                key={m.title}
                className="glass-panel group relative overflow-hidden rounded-xl border border-outline-variant p-6 transition-colors hover:border-primary/40"
              >
                <div className="mb-4 flex items-start justify-between">
                  <div className={`rounded-lg p-2 ${m.iconCls}`}>
                    <Icon name={m.icon} />
                  </div>
                  <span
                    className={`flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold ${
                      m.done ? "border-cyan/20 bg-cyan/10 text-cyan" : "border-primary/20 bg-surface-container text-primary"
                    }`}
                  >
                    {m.done && <Icon name="check_circle" className="text-[14px]" />}
                    {m.tag}
                  </span>
                </div>
                <h3 className={`mb-1 font-headline text-lg font-semibold ${m.done ? "text-on-surface/70" : ""}`}>
                  {m.title}
                </h3>
                <p className="mb-6 line-clamp-2 text-xs text-on-surface-variant">{m.desc}</p>
                <div className="mb-2 flex justify-between text-xs font-semibold">
                  <span className="text-on-surface">Progres</span>
                  <span className={m.pctCls}>{m.pct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-highest">
                  <div className={`h-full rounded-full ${m.barCls}`} style={{ width: `${m.pct}%` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Badges */}
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-headline text-xl font-bold text-on-surface">Lencana Saya</h2>
              <a href="#" className="text-sm text-primary hover:underline">Lihat Semua</a>
            </div>
            <div className="flex flex-wrap gap-4">
              {BADGES.map((b) => (
                <div key={b.label} className="group flex w-20 cursor-pointer flex-col items-center gap-2">
                  <div className={`relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border bg-surface-container-high ${b.ring} ${b.glow} transition-colors`}>
                    <Icon name={b.icon} className={`text-[28px] ${b.color}`} />
                  </div>
                  <span className="text-center text-[10px] font-semibold leading-tight text-on-surface-variant">
                    {b.label}
                  </span>
                </div>
              ))}
              <div className="flex w-20 flex-col items-center gap-2 opacity-40 grayscale">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-outline-variant bg-surface-container">
                  <Icon name="lock" className="text-[24px] text-on-surface-variant" />
                </div>
                <span className="text-center text-[10px] text-on-surface-variant">Terkunci</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: level + leaderboard */}
        <div className="flex flex-col gap-6 lg:col-span-1">
          <div className="glass-panel relative overflow-hidden rounded-xl border border-outline-variant p-6">
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-cyan/10 blur-2xl" />
            <div className="mb-6 flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-slate-300 bg-surface-container-high shadow-[0_0_15px_rgba(203,213,225,0.2)]">
                <Icon name="military_tech" className="text-[28px] text-slate-300" />
              </div>
              <div>
                <p className="text-xs text-on-surface-variant">Status Saat Ini</p>
                <h3 className="font-headline text-xl font-bold text-slate-200">Level Silver</h3>
              </div>
            </div>
            <div className="mb-2 flex justify-between text-xs">
              <span className="text-on-surface-variant">7.500 Poin</span>
              <span className="font-semibold text-primary">Menuju Gold (10k)</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-highest">
              <div className="relative h-full w-[75%] rounded-full bg-gradient-to-r from-slate-400 to-primary">
                <div className="absolute bottom-0 right-0 top-0 w-4 bg-white/30 blur-[2px]" />
              </div>
            </div>
          </div>

          <div className="glass-panel flex flex-1 flex-col rounded-xl border border-outline-variant p-6">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-headline text-lg font-bold text-on-surface">
                <Icon name="emoji_events" className="text-primary" /> Leaderboard
              </h3>
              <select className="rounded-md border border-outline-variant bg-surface-container px-2 py-1 text-xs text-on-surface outline-none focus:ring-1 focus:ring-primary">
                <option>ha terjaga</option>
                <option>tCO₂e</option>
              </select>
            </div>
            <div className="flex flex-1 flex-col gap-4">
              {RANKS.map((r) => (
                <div
                  key={r.rank}
                  className={`flex items-center gap-3 rounded-lg p-2 ${
                    r.top ? "border border-primary/20 bg-primary/5" : "transition-colors hover:bg-surface-container-high"
                  }`}
                >
                  <div className={`w-6 text-center font-bold ${r.numCls}`}>{r.rank}</div>
                  <div className="flex h-8 w-8 items-center justify-center rounded-full border border-outline-variant bg-surface-container text-xs">
                    {r.initials}
                  </div>
                  <div className="flex-1">
                    <h4 className="text-sm font-semibold text-on-surface">{r.name}</h4>
                    <p className={`text-[10px] ${r.scoreCls}`}>{r.score}</p>
                  </div>
                  {r.top && <Icon name="star" className="text-primary" />}
                </div>
              ))}
            </div>
            <button className="mt-4 w-full rounded-lg border border-outline-variant py-2 text-xs font-semibold text-on-surface-variant transition-colors hover:bg-surface-container">
              Lihat Peringkat Lengkap
            </button>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
