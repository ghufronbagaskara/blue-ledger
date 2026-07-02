"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AreaTrend } from "@/components/charts";
import { Icon } from "@/components/icon";
import { Stagger, StaggerItem } from "@/components/motion";
import { ErrorState, Skeleton } from "@/components/states";
import { Badge, StatCard } from "@/components/ui";
import { WorkspaceShell } from "@/components/workspace-shell";
import { api } from "@/lib/api";

type Project = {
  id: string;
  name: string;
  status: string;
  activity_type: string | null;
  area_ha: number;
  ndvi: number | null;
  health: string | null;
  tco2e: number;
  evidence_count: number;
  open_alerts: number;
  last_mrv_at: string | null;
};

type Alert = {
  id: string;
  project: string;
  severity: string;
  delta: number;
};

type Dashboard = {
  profile: { display_name: string; org_name: string; kyc_status: string };
  kpis: {
    balance: number;
    pending_payout: number;
    total_tco2e: number;
    area_ha: number;
    projects: number;
    analyzed_projects: number;
    evidence_count: number;
    open_alerts: number;
  };
  projects: Project[];
  alerts: Alert[];
  revenue_series: { month: string; amount: number }[];
};

const rp = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 0 });
const num = (n: number, d = 1) => n.toLocaleString("id-ID", { maximumFractionDigits: d });

const STATUS_TONE: Record<string, "gold" | "cyan" | "green" | "rose" | "amber" | "slate"> = {
  active: "green",
  verified: "cyan",
  monitoring: "amber",
  submitted: "gold",
  under_review: "gold",
  rejected: "rose",
  draft: "slate",
};

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <Skeleton className="h-20" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_0.9fr]">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}

export default function CommunityDashboard() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    setErr("");
    api("/community/dashboard")
      .then(setData)
      .catch((e) => setErr(e instanceof Error ? e.message : "Gagal memuat dashboard"));
  }, []);

  useEffect(() => {
    // Initial dashboard hydration from the API.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const revenue = useMemo(() => {
    if (!data?.revenue_series.length) return [];
    return data.revenue_series.map((p) => ({ month: p.month, amount: p.amount }));
  }, [data]);

  return (
    <WorkspaceShell role="community">
      {err ? (
        <ErrorState message={err} onRetry={load} />
      ) : !data ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge tone={data.profile.kyc_status === "verified" ? "green" : "amber"} icon="verified">
                  KYC {data.profile.kyc_status}
                </Badge>
                <Badge tone={data.kpis.open_alerts ? "rose" : "cyan"} icon={data.kpis.open_alerts ? "warning" : "satellite_alt"}>
                  {data.kpis.open_alerts ? `${data.kpis.open_alerts} alert terbuka` : "Monitoring stabil"}
                </Badge>
              </div>
              <h1 className="font-headline text-3xl font-bold text-on-surface">
                Halo, {data.profile.display_name}
              </h1>
              <p className="mt-1 max-w-[65ch] text-sm text-on-surface-variant">
                {data.profile.org_name} · pantau proyek, bukti lapangan, pendapatan, dan alert dari satu ruang kerja.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/community/field"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan/30 bg-cyan/10 px-4 text-sm font-semibold text-cyan transition-colors hover:bg-cyan/15"
              >
                <Icon name="add_a_photo" className="text-[18px]" /> Tambah Bukti
              </Link>
              <Link
                href="/community/mrv"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-on-primary transition-colors hover:bg-primary-fixed"
              >
                <Icon name="satellite_alt" className="text-[18px]" /> Jalankan MRV
              </Link>
            </div>
          </header>

          {data.alerts[0] && (
            <section className="rounded-2xl border border-rose-500/25 bg-rose-500/8 p-4" role="alert">
              <div className="flex flex-col gap-4 md:flex-row md:items-center">
                <div className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-300">
                  <Icon name="warning" />
                </div>
                <div className="flex-1">
                  <h2 className="font-headline text-lg font-semibold text-rose-200">
                    Alert {data.alerts[0].severity}: {data.alerts[0].project}
                  </h2>
                  <p className="mt-1 text-sm text-rose-100/75">
                    Tutupan turun {num(data.alerts[0].delta)}%. Kirim tim lapangan dan unggah bukti GPS untuk memperkuat verifikasi.
                  </p>
                </div>
                <Link
                  href="/community/field"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-400"
                >
                  Verifikasi Lapangan
                </Link>
              </div>
            </section>
          )}

          <Stagger className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StaggerItem>
              <StatCard
                icon="account_balance_wallet"
                label="Saldo tersedia"
                tone="gold"
                glow
                value={<>Rp {rp(data.kpis.balance)}</>}
                foot={`${rp(data.kpis.pending_payout)} pending payout`}
              />
            </StaggerItem>
            <StaggerItem>
              <StatCard
                icon="co2"
                label="tCO2e terbit"
                value={`${num(data.kpis.total_tco2e, 0)} ton`}
                foot={`${data.kpis.analyzed_projects}/${data.kpis.projects} proyek sudah MRV`}
              />
            </StaggerItem>
            <StaggerItem>
              <StatCard
                icon="forest"
                label="Luas terpantau"
                value={`${num(data.kpis.area_ha)} ha`}
                foot={`${data.kpis.evidence_count} bukti lapangan tersimpan`}
              />
            </StaggerItem>
            <StaggerItem>
              <StatCard
                icon="task_alt"
                label="Kesiapan proyek"
                value={`${data.kpis.projects ? Math.round((data.kpis.analyzed_projects / data.kpis.projects) * 100) : 0}%`}
                foot="berdasarkan proyek yang sudah dianalisis"
              />
            </StaggerItem>
          </Stagger>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_0.9fr]">
            <div className="glass-panel rounded-2xl border border-outline p-5 md:p-6">
              <div className="mb-5 flex flex-col justify-between gap-2 md:flex-row md:items-center">
                <div>
                  <h2 className="font-headline text-xl font-semibold text-on-surface">Tren Pendapatan</h2>
                  <p className="text-sm text-on-surface-variant">Penjualan kredit yang sudah dibayar buyer.</p>
                </div>
                <Link href="/community/payout" className="text-sm font-medium text-primary hover:text-primary-fixed">
                  Kelola payout
                </Link>
              </div>
              {revenue.length ? (
                <AreaTrend
                  data={revenue}
                  x="month"
                  y="amount"
                  height={260}
                  unit="IDR"
                  yTickFormatter={(v) => `${Math.round(v / 1_000_000)}M`}
                />
              ) : (
                <div className="flex min-h-64 items-center justify-center rounded-xl border border-dashed border-outline-variant text-center text-sm text-on-surface-variant">
                  Belum ada penjualan berbayar. Terbitkan kredit, lalu listing akan masuk marketplace.
                </div>
              )}
            </div>

            <div className="glass-panel rounded-2xl border border-outline p-5 md:p-6">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="font-headline text-xl font-semibold text-on-surface">Tugas Terdekat</h2>
                  <p className="text-sm text-on-surface-variant">Dihitung dari data proyek saat ini.</p>
                </div>
                <Icon name="assignment" className="text-cyan" />
              </div>
              <div className="divide-y divide-outline-variant/60">
                <Link href="/community/projects" className="flex min-h-16 items-center justify-between gap-4 py-4">
                  <span className="text-sm text-on-surface">Lengkapi project draft/submitted</span>
                  <span className="font-mono text-sm text-primary">
                    {data.projects.filter((p) => ["draft", "submitted"].includes(p.status)).length}
                  </span>
                </Link>
                <Link href="/community/mrv" className="flex min-h-16 items-center justify-between gap-4 py-4">
                  <span className="text-sm text-on-surface">Proyek belum punya hasil MRV</span>
                  <span className="font-mono text-sm text-cyan">
                    {data.projects.filter((p) => !p.last_mrv_at).length}
                  </span>
                </Link>
                <Link href="/community/field" className="flex min-h-16 items-center justify-between gap-4 py-4">
                  <span className="text-sm text-on-surface">Proyek tanpa bukti lapangan</span>
                  <span className="font-mono text-sm text-amber-300">
                    {data.projects.filter((p) => p.evidence_count === 0).length}
                  </span>
                </Link>
              </div>
            </div>
          </section>

          <section className="glass-panel overflow-hidden rounded-2xl border border-outline">
            <div className="flex flex-col justify-between gap-3 border-b border-outline-variant p-5 md:flex-row md:items-center md:px-6">
              <div>
                <h2 className="font-headline text-xl font-semibold text-on-surface">Portofolio Proyek</h2>
                <p className="text-sm text-on-surface-variant">Status, kesehatan satelit, bukti lapangan, dan alert.</p>
              </div>
              <Link href="/community/projects" className="text-sm font-medium text-primary hover:text-primary-fixed">
                Buka proyek
              </Link>
            </div>
            {data.projects.length === 0 ? (
              <div className="p-6">
                <div className="rounded-xl border border-dashed border-outline-variant p-8 text-center text-sm text-on-surface-variant">
                  Belum ada proyek. Buat proyek pertama untuk mulai MRV dan penerbitan kredit.
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="border-b border-outline-variant bg-surface-container-low text-xs uppercase tracking-wider text-on-surface-variant">
                    <tr>
                      <th className="px-5 py-3 font-medium">Proyek</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Area / tCO2e</th>
                      <th className="px-5 py-3 font-medium">Kesehatan</th>
                      <th className="px-5 py-3 font-medium">Bukti</th>
                      <th className="px-5 py-3 text-right font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/60">
                    {data.projects.map((p) => (
                      <tr key={p.id} className="hover:bg-surface-container-low/50">
                        <td className="px-5 py-4">
                          <div className="font-medium text-on-surface">{p.name}</div>
                          <div className="text-xs text-on-surface-variant">{p.activity_type ?? "belum diklasifikasi"}</div>
                        </td>
                        <td className="px-5 py-4">
                          <Badge tone={STATUS_TONE[p.status] ?? "slate"}>{p.status}</Badge>
                        </td>
                        <td className="px-5 py-4 font-mono text-xs text-on-surface-variant">
                          <div>{num(p.area_ha)} ha</div>
                          <div className="text-cyan">{num(p.tco2e, 0)} tCO2e</div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="text-sm text-on-surface">{p.health ?? "Belum MRV"}</div>
                          <div className="text-xs text-on-surface-variant">NDVI {p.ndvi == null ? "-" : num(p.ndvi, 2)}</div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="text-sm text-on-surface">{p.evidence_count} foto</div>
                          <div className={p.open_alerts ? "text-xs text-rose-300" : "text-xs text-on-surface-variant"}>
                            {p.open_alerts ? `${p.open_alerts} alert` : "tanpa alert"}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link href="/community/mrv" className="text-sm font-medium text-primary hover:text-primary-fixed">
                            MRV
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </WorkspaceShell>
  );
}
