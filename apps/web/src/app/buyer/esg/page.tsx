import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";

/* Ported from Stitch scr_esg (ESG report builder). ponytail: config form is
   uncontrolled (visual); wire to a real /reports/esg export (server PDF) in
   Phase 4/6. Live preview is static mock data. */

const PROJECTS = [
  { name: "Mangrove Berau", vol: "75k tCO₂e", checked: true, primary: true },
  { name: "Raja Ampat Mangrove", vol: "32k tCO₂e", checked: true },
  { name: "Kalimantan Peatlands", vol: "12k tCO₂e", checked: false },
];

const FORMATS = [
  { icon: "picture_as_pdf", label: "PDF", checked: true },
  { icon: "csv", label: "CSV" },
  { icon: "table_view", label: "Excel" },
];

const RETIREMENTS = [
  { project: "Mangrove Berau", date: "12 Jun 2026", vol: "25.000", serial: "VCS-1823-ID-25K" },
  { project: "Mangrove Berau", date: "01 Mei 2026", vol: "50.000", serial: "VCS-1823-ID-50K" },
  { project: "Raja Ampat Mangrove", date: "15 Mar 2026", vol: "32.000", serial: "VCS-9912-ID-32K" },
];

function Toggle({ label, desc, defaultChecked }: { label: string; desc: string; defaultChecked?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-on-surface">{label}</p>
        <p className="mt-0.5 text-xs text-on-surface-variant">{desc}</p>
      </div>
      <label className="relative inline-flex cursor-pointer items-center">
        <input type="checkbox" defaultChecked={defaultChecked} className="peer sr-only" />
        <div className="h-5 w-9 rounded-full bg-outline-variant transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all peer-checked:bg-primary peer-checked:after:translate-x-4" />
      </label>
    </div>
  );
}

export default function EsgReport() {
  return (
    <WorkspaceShell role="buyer" padded={false}>
      <div className="flex h-dvh overflow-hidden">
        {/* Config panel */}
        <aside className="flex w-[360px] shrink-0 flex-col border-r border-outline-variant bg-surface-container">
          <div className="border-b border-outline-variant p-6">
            <h2 className="flex items-center gap-2 font-headline text-xl font-bold text-on-surface">
              <Icon name="tune" className="text-primary" /> Konfigurasi Laporan
            </h2>
            <p className="mt-1 text-sm text-on-surface-variant">
              Sesuaikan parameter laporan ESG Anda sebelum melakukan ekspor.
            </p>
          </div>

          <div className="scrollbar-hide flex-1 space-y-8 overflow-y-auto p-6">
            {/* Period */}
            <div className="space-y-3">
              <label className="block text-sm font-medium uppercase tracking-wider text-on-surface-variant">
                Periode Laporan
              </label>
              <div className="relative">
                <select className="w-full appearance-none rounded-lg border border-outline bg-surface py-3 pl-4 pr-10 text-on-surface outline-none transition-all focus:border-primary focus:ring-1 focus:ring-primary">
                  <option>Year to Date (2026)</option>
                  <option>Tahun Penuh 2025</option>
                  <option>Q4 2025</option>
                  <option>Kustom…</option>
                </select>
                <Icon name="expand_more" className="pointer-events-none absolute right-3 top-3.5 text-on-surface-variant" />
              </div>
            </div>

            {/* Projects */}
            <div className="space-y-3">
              <div className="flex items-end justify-between">
                <label className="block text-sm font-medium uppercase tracking-wider text-on-surface-variant">
                  Proyek Termasuk
                </label>
                <button className="text-xs text-primary hover:underline">Pilih Semua</button>
              </div>
              <div className="space-y-2">
                {PROJECTS.map((p) => (
                  <label
                    key={p.name}
                    className={`flex cursor-pointer items-center rounded-lg border p-3 transition-all ${
                      p.primary ? "border-primary bg-primary/15" : "border-outline bg-surface hover:border-outline-variant"
                    }`}
                  >
                    <input type="checkbox" defaultChecked={p.checked} className="h-5 w-5 rounded border-outline accent-primary" />
                    <span className={`ml-3 text-sm ${p.primary ? "font-medium text-on-surface" : "text-on-surface"}`}>
                      {p.name}
                    </span>
                    <span className="ml-auto rounded-full border border-outline bg-surface-container px-2 py-1 text-xs text-on-surface-variant">
                      {p.vol}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Format */}
            <div className="space-y-3">
              <label className="block text-sm font-medium uppercase tracking-wider text-on-surface-variant">
                Format Ekspor
              </label>
              <div className="grid grid-cols-3 gap-3">
                {FORMATS.map((f) => (
                  <label key={f.label} className="cursor-pointer">
                    <input type="radio" name="format" defaultChecked={f.checked} className="peer sr-only" />
                    <div className="flex flex-col items-center gap-1 rounded-lg border border-outline bg-surface py-3 transition-all hover:border-outline-variant peer-checked:border-primary peer-checked:bg-primary/15 peer-checked:[&>span]:text-primary">
                      <Icon name={f.icon} className="text-on-surface-variant" />
                      <span className="text-xs font-medium text-on-surface">{f.label}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Toggles */}
            <div className="space-y-4 border-t border-outline-variant pt-2">
              <Toggle label="Sertakan Sertifikat" desc="Lampirkan PDF sertifikat per proyek" defaultChecked />
              <Toggle label="Tampilkan Serial Number" desc="Detail hash-chain tx & serial" defaultChecked />
            </div>
          </div>

          <div className="border-t border-outline-variant bg-surface-container p-6">
            <button className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3.5 font-bold text-on-primary shadow-[0_0_15px_rgba(212,175,55,0.3)] transition-all hover:bg-primary-fixed active:scale-[0.98]">
              <Icon name="download" /> Ekspor Laporan
            </button>
            <p className="mt-3 text-center text-xs text-on-surface-variant">
              Dokumen akan di-generate dalam 5-10 detik.
            </p>
          </div>
        </aside>

        {/* A4 live preview */}
        <main className="relative flex flex-1 justify-center overflow-y-auto bg-surface-container-lowest p-8">
          <div className="pointer-events-none absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(#404040 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
          <div className="absolute right-8 top-6 z-10 flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container/80 px-4 py-2 text-sm text-on-surface-variant backdrop-blur-sm">
            <span className="h-2 w-2 animate-pulse rounded-full bg-cyan" /> Live Preview Aktif
          </div>

          <div className="z-10 w-[800px] max-w-full shrink-0 bg-white text-gray-900 shadow-2xl">
            <div className="flex h-full flex-col p-12">
              <header className="mb-8 flex items-start justify-between border-b-2 border-gray-200 pb-6">
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-gray-500">Dokumen Resmi</p>
                  <h1 className="font-headline text-3xl font-bold text-gray-900">LAPORAN DAMPAK ESG 2026</h1>
                  <p className="mt-2 text-sm text-gray-600">Periode: 1 Januari 2026 - 23 Juni 2026</p>
                </div>
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-yellow-200">
                  <Icon name="waves" className="text-3xl text-on-primary" />
                </div>
              </header>

              {/* Summary */}
              <section className="relative mb-8 overflow-hidden rounded-2xl bg-gray-900 p-8 text-white shadow-lg">
                <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
                <div className="absolute -bottom-10 -left-10 h-48 w-48 rounded-full bg-cyan/10 blur-2xl" />
                <div className="relative z-10">
                  <p className="mb-2 flex items-center gap-2 text-sm font-medium uppercase tracking-wide text-gray-400">
                    <Icon name="eco" className="text-sm text-cyan" /> Total tCO₂e Di-offset
                  </p>
                  <div className="flex items-baseline gap-3">
                    <h2 className="font-headline text-6xl font-black text-cyan">107.0K</h2>
                    <span className="text-xl font-medium text-gray-400">ton</span>
                  </div>
                  <div className="mt-8 grid grid-cols-2 gap-8 border-t border-gray-800 pt-6">
                    <div>
                      <p className="mb-1 text-xs uppercase tracking-wider text-gray-500">Ekuivalen Mobil</p>
                      <p className="text-lg font-semibold text-white">~23.400 <span className="text-sm font-normal text-gray-400">kendaraan/thn</span></p>
                    </div>
                    <div>
                      <p className="mb-1 text-xs uppercase tracking-wider text-gray-500">Proyek Didukung</p>
                      <p className="text-lg font-semibold text-white">2 <span className="text-sm font-normal text-gray-400">lokasi aktif</span></p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Chart */}
              <section className="mb-8">
                <h3 className="mb-4 flex items-center gap-2 font-headline text-lg font-bold text-gray-900">
                  <Icon name="trending_up" className="text-gray-500" /> Pertumbuhan Offset Bulanan
                </h3>
                <div className="relative h-48 w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-50 p-4">
                  <svg className="h-full w-full" viewBox="0 0 800 200" preserveAspectRatio="none">
                    {[50, 100, 150].map((y) => (
                      <line key={y} x1="0" x2="800" y1={y} y2={y} stroke="#E5E7EB" strokeWidth="1" />
                    ))}
                    <defs>
                      <linearGradient id="esgGold" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#D4AF37" />
                        <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path d="M0,180 C100,160 200,170 300,120 C400,70 500,90 600,40 C700,-10 800,20 800,20 L800,200 L0,200 Z" fill="url(#esgGold)" opacity="0.2" />
                    <path d="M0,180 C100,160 200,170 300,120 C400,70 500,90 600,40 C700,-10 800,20 800,20" fill="none" stroke="#D4AF37" strokeWidth="4" strokeLinecap="round" />
                    {[[300, 120], [600, 40]].map(([cx, cy]) => (
                      <circle key={cx} cx={cx} cy={cy} r="4" fill="#121212" stroke="#D4AF37" strokeWidth="2" />
                    ))}
                  </svg>
                  <div className="absolute bottom-1 left-0 flex w-full justify-between px-6 text-[10px] font-medium text-gray-400">
                    {["Jan", "Mar", "Mei", "Jul", "Sep", "Des"].map((m) => <span key={m}>{m}</span>)}
                  </div>
                </div>
              </section>

              {/* Retirement table */}
              <section className="flex-1">
                <h3 className="mb-4 flex items-center gap-2 font-headline text-lg font-bold text-gray-900">
                  <Icon name="list_alt" className="text-gray-500" /> Riwayat Retirement &amp; Serial
                </h3>
                <div className="overflow-hidden rounded-xl border border-gray-200">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-gray-200 bg-gray-50 font-medium text-gray-600">
                      <tr>
                        <th className="px-4 py-3">Nama Proyek</th>
                        <th className="px-4 py-3">Tanggal</th>
                        <th className="px-4 py-3 text-right">Volume (tCO₂e)</th>
                        <th className="hidden px-4 py-3 sm:table-cell">Serial ID</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-gray-800">
                      {RETIREMENTS.map((r, i) => (
                        <tr key={i} className="transition-colors hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium">{r.project}</td>
                          <td className="px-4 py-3 text-gray-500">{r.date}</td>
                          <td className="px-4 py-3 text-right font-semibold">{r.vol}</td>
                          <td className="hidden px-4 py-3 font-mono text-xs text-gray-400 sm:table-cell">{r.serial}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Footer */}
              <footer className="mt-8 flex items-end justify-between border-t border-gray-200 pt-6">
                <div>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">SDG Alignment</p>
                  <div className="flex gap-2">
                    <div className="rounded bg-[#3F7E44] px-2 py-1 text-[10px] font-bold text-white">13 CLIMATE ACTION</div>
                    <div className="rounded bg-[#0A97D9] px-2 py-1 text-[10px] font-bold text-white">14 LIFE BELOW WATER</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="inline-flex -rotate-2 items-center justify-center rounded-full border-2 border-[#D4AF37] px-4 py-1.5 opacity-80">
                    <Icon name="verified" className="mr-1 text-sm text-[#D4AF37]" />
                    <span className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">Verified by BlueLedger</span>
                  </div>
                  <p className="mt-2 text-[10px] text-gray-400">Hash: 0x8f…3a9c • Generated on-chain</p>
                </div>
              </footer>
            </div>
          </div>
        </main>
      </div>
    </WorkspaceShell>
  );
}
