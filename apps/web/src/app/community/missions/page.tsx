"use client";

import { useEffect, useState } from "react";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";
import { ErrorState, Skeleton } from "@/components/states";
import { api } from "@/lib/api";

/* Missions, level + leaderboard are computed from real project/credit data.
   No mock fallback: workspace data should fail visibly when the API is down. */

type ApiMission = { title: string; icon: string; progress: number; target: number; reward: number; done: boolean; pct: number };
type ApiRank = { rank: number; name: string; ha: number; tco2e: number; me: boolean };
type Missions = {
  points: number; level: string; next_level: string | null; next_at: number | null;
  level_floor: number; ha: number; issued: number; missions: ApiMission[]; leaderboard: ApiRank[];
};

const BADGES = [
  { icon: "psychiatry", label: "Pioneer Mangrove", ring: "border-primary/30", color: "text-primary", glow: "shadow-[0_0_20px_rgba(212,175,55,0.1)]" },
  { icon: "shield_with_heart", label: "Guardian Hijau", ring: "border-cyan/30", color: "text-cyan", glow: "shadow-[0_0_20px_rgba(56,189,248,0.1)]" },
  { icon: "star", label: "Top Contributor", ring: "border-outline", color: "text-on-surface-variant", glow: "" },
];

const initials = (n: string) => n.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
const fmt = (n: number) => n.toLocaleString("id-ID");

export default function MissionsPage() {
  const [d, setD] = useState<Missions | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api("/community/missions")
      .then((r: Missions) => setD(r))
      .catch((e) => setErr(e instanceof Error ? e.message : "Gagal memuat misi"));
  }, []);

  if (err) {
    return <WorkspaceShell role="community"><ErrorState message={err} /></WorkspaceShell>;
  }

  if (!d) {
    return (
      <WorkspaceShell role="community">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3" aria-busy="true" aria-live="polite">
          <div className="space-y-5 lg:col-span-2">
            <Skeleton className="h-20" />
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-52" />)}
            </div>
          </div>
          <Skeleton className="h-96" />
        </div>
      </WorkspaceShell>
    );
  }

  const levelPct = d.next_at && d.next_at > d.level_floor
    ? Math.min(100, Math.round(((d.points - d.level_floor) / (d.next_at - d.level_floor)) * 100))
    : 100;

  return (
    <WorkspaceShell role="community">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left: missions + badges */}
        <div className="flex flex-col gap-8 lg:col-span-2">
          <div>
            <h2 className="mb-2 font-headline text-3xl font-bold text-on-surface">Misi Aktif</h2>
            <p className="text-sm text-on-surface-variant">
              Selesaikan misi konservasi untuk naik level dan membuka lencana — progres dihitung
              dari data proyek &amp; kredit nyata Anda.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {d.missions.map((m) => (
              <div
                key={m.title}
                className="glass-panel group relative overflow-hidden rounded-xl border border-outline-variant p-6 transition-colors hover:border-primary/40"
              >
                <div className="mb-4 flex items-start justify-between">
                  <div className={`rounded-lg p-2 ${m.done ? "bg-cyan/15 text-cyan" : "bg-primary/15 text-primary"}`}>
                    <Icon name={m.icon} />
                  </div>
                  <span
                    className={`flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold ${
                      m.done ? "border-cyan/20 bg-cyan/10 text-cyan" : "border-primary/20 bg-surface-container text-primary"
                    }`}
                  >
                    {m.done && <Icon name="check_circle" className="text-[14px]" />}
                    {m.done ? "Selesai" : `${m.reward} Poin`}
                  </span>
                </div>
                <h3 className={`mb-1 font-headline text-lg font-semibold ${m.done ? "text-on-surface/70" : ""}`}>
                  {m.title}
                </h3>
                <p className="mb-6 text-xs text-on-surface-variant">
                  {fmt(m.progress)} / {fmt(m.target)} tercapai
                </p>
                <div className="mb-2 flex justify-between text-xs font-semibold">
                  <span className="text-on-surface">Progres</span>
                  <span className={m.done ? "text-cyan" : "text-primary"}>{m.pct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-highest">
                  <div
                    className={`h-full rounded-full ${m.done ? "bg-cyan shadow-[0_0_10px_rgba(56,189,248,0.5)]" : "bg-gradient-to-r from-primary to-yellow-200 shadow-[0_0_10px_rgba(212,175,55,0.5)]"}`}
                    style={{ width: `${m.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Badges */}
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-headline text-xl font-bold text-on-surface">Lencana Saya</h2>
              <span className="text-sm text-on-surface-variant">{d.missions.filter((m) => m.done).length} terbuka</span>
            </div>
            <div className="flex flex-wrap gap-4">
              {BADGES.map((b, i) => {
                const unlocked = i < d.missions.filter((m) => m.done).length;
                return (
                  <div key={b.label} className={`group flex w-20 flex-col items-center gap-2 ${unlocked ? "" : "opacity-40 grayscale"}`}>
                    <div className={`relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border bg-surface-container-high ${b.ring} ${b.glow}`}>
                      <Icon name={b.icon} className={`text-[28px] ${b.color}`} />
                    </div>
                    <span className="text-center text-[10px] font-semibold leading-tight text-on-surface-variant">
                      {b.label}
                    </span>
                  </div>
                );
              })}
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
                <p className="text-xs text-on-surface-variant">Status Saat Ini · {fmt(d.points)} poin</p>
                <h3 className="font-headline text-xl font-bold text-slate-200">Level {d.level}</h3>
              </div>
            </div>
            <div className="mb-2 flex justify-between text-xs">
              <span className="text-on-surface-variant">{fmt(d.points)} Poin</span>
              <span className="font-semibold text-primary">
                {d.next_level ? `Menuju ${d.next_level} (${fmt(d.next_at ?? 0)})` : "Level maksimum"}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-highest">
              <div className="relative h-full rounded-full bg-gradient-to-r from-slate-400 to-primary" style={{ width: `${levelPct}%` }}>
                <div className="absolute bottom-0 right-0 top-0 w-4 bg-white/30 blur-[2px]" />
              </div>
            </div>
          </div>

          <div className="glass-panel flex flex-1 flex-col rounded-xl border border-outline-variant p-6">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-headline text-lg font-bold text-on-surface">
                <Icon name="emoji_events" className="text-primary" /> Leaderboard
              </h3>
              <span className="text-xs text-on-surface-variant">tCO₂e terbit</span>
            </div>
            <div className="flex flex-1 flex-col gap-4">
              {d.leaderboard.map((r) => (
                <div
                  key={r.rank}
                  className={`flex items-center gap-3 rounded-lg p-2 ${
                    r.me ? "border border-primary/20 bg-primary/5" : "transition-colors hover:bg-surface-container-high"
                  }`}
                >
                  <div className={`w-6 text-center font-bold ${r.rank === 1 ? "text-primary" : "text-on-surface-variant"}`}>{r.rank}</div>
                  <div className="flex h-8 w-8 items-center justify-center rounded-full border border-outline-variant bg-surface-container text-xs">
                    {initials(r.name)}
                  </div>
                  <div className="flex-1">
                    <h4 className="text-sm font-semibold text-on-surface">{r.name}{r.me && " (Anda)"}</h4>
                    <p className="text-[10px] text-on-surface-variant">{fmt(r.tco2e)} tCO₂e · {fmt(r.ha)} ha</p>
                  </div>
                  {r.rank === 1 && <Icon name="star" className="text-primary" />}
                </div>
              ))}
              {d.leaderboard.length === 0 && (
                <p className="text-center text-sm text-on-surface-variant">Belum ada peringkat.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
