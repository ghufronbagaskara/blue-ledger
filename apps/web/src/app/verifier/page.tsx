import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";

/* Ported from Stitch scr_review. ponytail: mock queue — wire to
   /verifier/queue when the review state machine lands (Phase 6). Filters &
   pagination are presentational for now. */

type Row = {
  project: string;
  community: string;
  area: string;
  tco2e: string;
  confidence: "tinggi" | "standar";
  sla: string;
  slaUrgent?: boolean;
  status: { label: string; tone: "neutral" | "blue" | "red" };
  action: { label: string; icon: string; primary?: boolean };
  danger?: boolean;
};

const ROWS: Row[] = [
  {
    project: "Mangrove Teluk Benoa", community: "Pokmaswas Segara Hijau", area: "142,6 ha",
    tco2e: "48.210 tCO₂e", confidence: "tinggi", sla: "Sisa: 24 Jam",
    status: { label: "Baru", tone: "neutral" }, action: { label: "Tinjau", icon: "arrow_forward" },
  },
  {
    project: "Restorasi Delta Mahakam", community: "Koperasi Rimba Jaya", area: "850,0 ha",
    tco2e: "124.500 tCO₂e", confidence: "standar", sla: "Sisa: 48 Jam",
    status: { label: "Dalam Review", tone: "blue" }, action: { label: "Lanjut", icon: "arrow_forward" },
  },
  {
    project: "Hutan Bakau Berau", community: "Lembaga Desa Pesisir", area: "312,4 ha",
    tco2e: "56.000 tCO₂e", confidence: "tinggi", sla: "Sisa: 12 Jam", slaUrgent: true,
    status: { label: "Penting", tone: "red" }, action: { label: "Tinjau Segera", icon: "flash_on", primary: true },
    danger: true,
  },
];

const STATUS_TONE: Record<string, string> = {
  neutral: "bg-slate-800 text-slate-300 border-transparent",
  blue: "bg-blue-950/40 text-blue-300 border-blue-900/50",
  red: "bg-red-950/50 text-red-300 border-red-900/50 shadow-[0_0_10px_rgba(248,113,113,0.1)]",
};

function ConfidenceBadge({ level }: { level: "tinggi" | "standar" }) {
  if (level === "tinggi")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-800/50 bg-cyan-950/50 px-2.5 py-1 text-xs font-medium text-cyan-300 shadow-[0_0_10px_rgba(56,189,248,0.1)]">
        <Icon name="verified" className="text-[14px]" /> Tinggi
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-high px-2.5 py-1 text-xs font-medium text-on-surface-variant">
      <Icon name="check_circle" className="text-[14px]" /> Standar
    </span>
  );
}

export default function ReviewQueue() {
  return (
    <WorkspaceShell role="verifier">
      {/* Header */}
      <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="mb-2 font-headline text-3xl font-semibold tracking-tight text-on-surface">
            Antrian Review Proyek
          </h2>
          <p className="max-w-2xl text-sm text-on-surface-variant">
            Tinjau dan validasi klaim karbon dari komunitas mitra.
          </p>
        </div>
        <button className="flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container-high px-4 py-2 text-sm font-medium transition-colors hover:border-primary hover:text-primary">
          <Icon name="download" className="text-[18px]" /> Ekspor Data
        </button>
      </div>

      {/* Filters */}
      <div className="mb-8 flex flex-col items-center justify-between gap-4 rounded-xl border border-outline-variant bg-surface-container-high/40 p-4 backdrop-blur-sm md:flex-row">
        <div className="flex w-full flex-col gap-4 md:w-auto md:flex-row">
          {[
            ["filter_list", ["Semua Tingkat Keyakinan", "Tinggi", "Standar", "Rendah"]],
            ["stacks", ["Semua Status", "Baru", "Menunggu Data", "Dalam Review"]],
          ].map(([icon, opts]) => (
            <div key={icon as string} className="relative w-full md:w-64">
              <Icon name={icon as string} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant" />
              <select className="w-full cursor-pointer appearance-none rounded-lg border border-outline-variant bg-surface py-2 pl-10 pr-8 text-sm text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary">
                {(opts as string[]).map((o) => <option key={o}>{o}</option>)}
              </select>
              <Icon name="expand_more" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant" />
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 text-sm text-on-surface-variant">
          <span>
            Menampilkan <strong className="text-on-surface">1-3</strong> dari{" "}
            <strong className="text-on-surface">24</strong> proyek
          </span>
          <div className="ml-2 flex gap-1">
            <button className="rounded-lg p-1 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface">
              <Icon name="chevron_left" className="text-[18px]" />
            </button>
            <button className="rounded-lg p-1 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface">
              <Icon name="chevron_right" className="text-[18px]" />
            </button>
          </div>
        </div>
      </div>

      {/* Queue table */}
      <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-high/30 shadow-2xl backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-high/80 text-xs uppercase tracking-wider text-on-surface-variant">
                <th className="px-6 py-4 font-semibold">Proyek &amp; Komunitas</th>
                <th className="px-6 py-4 font-semibold">Metrik (Luas / tCO₂e)</th>
                <th className="px-6 py-4 font-semibold">Keyakinan</th>
                <th className="px-6 py-4 font-semibold">SLA / Status</th>
                <th className="px-6 py-4 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {ROWS.map((r) => (
                <tr
                  key={r.project}
                  className={`group transition-colors hover:bg-surface/40 ${r.danger ? "bg-red-950/10" : ""}`}
                >
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-on-surface transition-colors group-hover:text-primary">
                        {r.project}
                      </span>
                      <span className="mt-1 flex items-center gap-1 text-xs text-on-surface-variant">
                        <Icon name="group" className="text-[14px]" /> {r.community}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1 font-mono">
                      <span className="text-sm text-cyan-100">{r.area}</span>
                      <span className="text-xs text-cyan-200/70">{r.tco2e}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <ConfidenceBadge level={r.confidence} />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1.5">
                      <span className={`flex items-center gap-1 text-xs ${r.slaUrgent ? "font-medium text-amber-400" : "text-on-surface-variant"}`}>
                        <Icon name={r.slaUrgent ? "warning" : "schedule"} className="text-[14px]" /> {r.sla}
                      </span>
                      <span className={`inline-flex w-fit items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${STATUS_TONE[r.status.tone]}`}>
                        {r.status.label}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm transition-all active:scale-95 ${
                        r.action.primary
                          ? "bg-primary font-bold text-on-primary shadow-[0_0_15px_rgba(212,175,55,0.2)] hover:bg-primary-fixed"
                          : "border border-primary/30 bg-primary/10 font-medium text-primary hover:bg-primary/20"
                      }`}
                    >
                      {r.action.label}
                      <Icon name={r.action.icon} className="ml-1 text-[18px]" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-outline-variant bg-surface-container-high/50 px-6 py-4 text-xs text-on-surface-variant">
          <span>Update terakhir: Hari ini, 09:42 WIB</span>
          <button className="flex items-center gap-1 transition-colors hover:text-primary">
            <Icon name="refresh" className="text-[14px]" /> Muat Ulang
          </button>
        </div>
      </div>
    </WorkspaceShell>
  );
}
