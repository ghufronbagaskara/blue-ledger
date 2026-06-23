"use client";

import { useCallback, useEffect, useState } from "react";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";
import { api } from "@/lib/api";

/* Ported from Stitch scr_payout. Hero numbers + transactions wired to
   /community/wallet (real revenue from buyer purchases); chart stays
   decorative. Falls back to mock when the wallet is empty. */

const METHODS = [
  { name: "Bank BCA", masked: "**** **** 8921", badge: "Utama", logo: "BCA", logoBg: "bg-blue-900", dim: false },
  { name: "Bank Mandiri", masked: "**** **** 3342", logo: "MANDIRI", logoBg: "bg-blue-500", dim: true },
  { name: "GoPay", masked: "+62 812 **** 992", logo: "GoPay", logoBg: "bg-[#00AED6]", dim: true },
];

type Tx = {
  date: string; desc: string; icon: string; iconTone: "neutral" | "gold" | "error";
  ref: string; status: "Berhasil" | "Diproses" | "Gagal"; amount: string; failed?: boolean;
};
const MOCK_TXNS: Tx[] = [
  { date: "24 Jun 2026, 14:30", desc: "Penjualan Kredit (Proyek A)", icon: "sell", iconTone: "neutral", ref: "TRX-99281-A", status: "Berhasil", amount: "+ Rp 4.500.000" },
  { date: "22 Jun 2026, 09:15", desc: "Payout ke BCA ****8921", icon: "account_balance", iconTone: "gold", ref: "WD-77123-X", status: "Diproses", amount: "- Rp 2.100.000" },
  { date: "18 Jun 2026, 11:20", desc: "Penjualan Kredit (Proyek B)", icon: "sell", iconTone: "neutral", ref: "TRX-99280-B", status: "Berhasil", amount: "+ Rp 1.250.000" },
];

type ApiTx = { kind: string; desc: string; amount: number; status: string; date: string };
type Wallet = { earned: number; pending: number; withdrawn: number; balance: number; txns: ApiTx[] };

const STATUS: Record<string, { cls: string; dot: string }> = {
  Berhasil: { cls: "bg-cyan/10 text-cyan border-cyan/20", dot: "bg-cyan" },
  Diproses: { cls: "bg-primary/10 text-primary border-primary/20", dot: "bg-primary animate-pulse" },
  Gagal: { cls: "bg-rose-500/10 text-rose-400 border-rose-500/20", dot: "bg-rose-400" },
};
const ICON_TONE: Record<string, string> = {
  neutral: "bg-surface-container border-outline-variant text-white",
  gold: "bg-primary/10 border-primary/20 text-primary",
  error: "bg-rose-500/10 border-rose-500/20 text-rose-400",
};

const rp = (n: number) => n.toLocaleString("id-ID");

function toTx(t: ApiTx, i: number): Tx {
  const failed = t.status === "Gagal";
  const status = (t.status as Tx["status"]) in STATUS ? (t.status as Tx["status"]) : "Berhasil";
  return {
    date: t.date?.slice(0, 16).replace("T", ", ") ?? "",
    desc: t.desc,
    icon: t.kind === "payout" ? "account_balance" : "sell",
    iconTone: failed ? "error" : t.kind === "payout" ? "gold" : "neutral",
    ref: `${t.kind === "payout" ? "WD" : "TRX"}-${String(i + 1).padStart(5, "0")}`,
    status, amount: `${t.amount >= 0 ? "+" : "-"} Rp ${rp(Math.abs(t.amount))}`, failed,
  };
}

export default function PayoutPage() {
  const [w, setW] = useState<Wallet | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api("/community/wallet").then(setW).catch(() => {});
  }, []);
  useEffect(load, [load]);

  async function withdraw() {
    const max = w?.balance ?? 0;
    const raw = window.prompt(`Jumlah penarikan (saldo tersedia Rp ${rp(max)})`, String(Math.floor(max)));
    if (!raw) return;
    const amount = Number(raw.replace(/\D/g, ""));
    if (!amount) return;
    setBusy(true);
    try {
      await api("/community/payout", { method: "POST", body: JSON.stringify({ amount, simulate: true }) });
      load();
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Gagal");
    } finally {
      setBusy(false);
    }
  }

  const balance = w ? rp(w.balance) : "12.450.000";
  const pending = w ? rp(w.pending) : "2.100.000";
  const withdrawn = w ? rp(w.withdrawn) : "45.800.000";
  const txns: Tx[] = w && w.txns.length ? w.txns.map(toTx) : MOCK_TXNS;

  return (
    <WorkspaceShell role="community">
      <h1 className="mb-8 font-headline text-2xl font-semibold text-on-surface">Pendapatan &amp; Payout</h1>

      {/* Hero bento */}
      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="group relative col-span-1 overflow-hidden rounded-xl border border-primary/30 bg-surface-container-high p-8 lg:col-span-2">
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-primary/10 blur-2xl transition-all duration-700 group-hover:bg-primary/20" />
          <div className="relative z-10 flex h-full flex-col justify-between gap-6">
            <div>
              <div className="mb-2 flex items-center gap-2 text-primary">
                <Icon name="account_balance_wallet" className="text-sm" />
                <h3 className="text-sm font-semibold uppercase tracking-wider">Saldo Pendapatan</h3>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-medium text-white/70">Rp</span>
                <span className="font-headline text-5xl font-black tracking-tight text-white md:text-6xl">
                  {balance}
                </span>
              </div>
              <p className="mt-2 flex items-center gap-1 text-sm text-on-surface-variant">
                <Icon name="trending_up" className="text-xs text-emerald-400" />
                <span className="text-emerald-400">real-time</span> dari penjualan kredit
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-4">
              <button
                onClick={withdraw}
                disabled={busy}
                className="flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-bold text-on-primary shadow-[0_0_15px_rgba(212,175,55,0.3)] transition-all hover:bg-primary-fixed active:scale-95 disabled:opacity-50"
              >
                <Icon name="payments" /> {busy ? "Memproses…" : "Ajukan Penarikan"}
              </button>
              <button className="flex items-center gap-2 rounded-lg border border-outline bg-surface px-6 py-3 font-medium text-white transition-all hover:border-primary/50 active:scale-95">
                <Icon name="receipt_long" /> Laporan Pajak
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="glass-panel relative flex flex-1 flex-col justify-center overflow-hidden rounded-xl border border-outline p-6">
            <div className="absolute right-0 top-0 h-full w-2 bg-cyan/20" />
            <h4 className="mb-1 text-sm text-on-surface-variant">Pending Payout</h4>
            <div className="mb-2 font-headline text-2xl font-bold text-white">Rp {pending}</div>
            <span className="flex w-fit items-center gap-1 rounded border border-cyan/20 bg-cyan/10 px-2 py-1 text-xs text-cyan">
              <Icon name="schedule" className="text-[10px]" /> Sedang Diproses
            </span>
          </div>
          <div className="glass-panel flex flex-1 flex-col justify-center rounded-xl border border-outline p-6">
            <h4 className="mb-1 text-sm text-on-surface-variant">Total Ditarik</h4>
            <div className="font-headline text-2xl font-bold text-white">Rp {withdrawn}</div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-container-highest">
              <div className="h-full rounded-full bg-outline" style={{ width: "75%" }} />
            </div>
          </div>
        </div>
      </div>

      {/* Chart + methods */}
      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="glass-panel flex flex-col rounded-xl border border-outline p-6 lg:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <h3 className="font-headline text-lg font-semibold text-white">Tren Pertumbuhan Pendapatan</h3>
            <select className="rounded-lg border border-outline bg-surface-container px-3 py-1.5 text-sm text-white outline-none focus:border-cyan">
              <option>6 Bulan Terakhir</option>
              <option>Tahun Ini</option>
            </select>
          </div>
          <div className="relative flex min-h-[250px] w-full flex-1 items-end">
            <div className="relative z-10 flex h-full w-full items-end">
              <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 1000 300">
                <defs>
                  <linearGradient id="payoutGrad" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d="M0,300 L0,250 C100,240 200,180 300,200 C400,220 500,100 600,120 C700,140 800,50 900,40 L1000,20 L1000,300 Z" fill="url(#payoutGrad)" />
                <path className="glow-line" d="M0,250 C100,240 200,180 300,200 C400,220 500,100 600,120 C700,140 800,50 900,40 L1000,20" fill="none" stroke="#38bdf8" strokeWidth="3" />
              </svg>
            </div>
            <div className="absolute bottom-0 left-0 right-0 flex justify-between text-xs text-on-surface-variant">
              {["Jan", "Feb", "Mar", "Apr", "Mei", "Jun"].map((m) => <span key={m}>{m}</span>)}
            </div>
          </div>
        </div>

        <div className="glass-panel flex flex-col rounded-xl border border-outline p-6">
          <div className="mb-6 flex items-center justify-between">
            <h3 className="font-headline text-lg font-semibold text-white">Metode Penarikan</h3>
            <button className="text-primary transition-colors hover:text-white">
              <Icon name="add_circle" />
            </button>
          </div>
          <div className="flex flex-col gap-3">
            {METHODS.map((m) => (
              <div
                key={m.name}
                className={`group flex cursor-pointer items-center justify-between rounded-lg border border-outline-variant bg-surface p-4 transition-colors hover:border-primary/50 ${m.dim ? "opacity-70" : ""}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`flex h-10 w-10 items-center justify-center rounded text-[10px] font-bold text-white ${m.logoBg}`}>
                    {m.logo}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">{m.name}</div>
                    <div className="font-mono text-xs text-on-surface-variant">{m.masked}</div>
                  </div>
                </div>
                {m.badge && (
                  <span className="rounded border border-primary/20 bg-primary/10 px-2 py-1 text-xs text-primary">
                    {m.badge}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Transactions */}
      <div className="glass-panel overflow-hidden rounded-xl border border-outline">
        <div className="flex items-center justify-between border-b border-outline-variant p-6">
          <h3 className="font-headline text-lg font-semibold text-white">Riwayat Transaksi</h3>
          <div className="flex gap-2">
            {[["filter_list", "Filter"], ["download", "Export"]].map(([icon, label]) => (
              <button key={label} className="flex items-center gap-1 rounded-lg border border-outline bg-surface px-3 py-1.5 text-sm text-white transition-colors hover:bg-surface-container">
                <Icon name={icon} className="text-[16px]" /> {label}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low text-xs uppercase tracking-wider text-on-surface-variant">
                {["Tanggal", "Keterangan", "ID Referensi", "Status", "Jumlah"].map((h, i) => (
                  <th key={h} className={`p-4 font-medium ${i === 4 ? "text-right" : ""}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {txns.map((t) => (
                <tr key={t.ref} className="transition-colors hover:bg-surface-container-low/50">
                  <td className="whitespace-nowrap p-4 text-on-surface-variant">{t.date}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-full border ${ICON_TONE[t.iconTone]}`}>
                        <Icon name={t.icon} className="text-[16px]" />
                      </div>
                      <span className="font-medium text-white">{t.desc}</span>
                    </div>
                  </td>
                  <td className="p-4 font-mono text-xs text-on-surface-variant">{t.ref}</td>
                  <td className="p-4">
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${STATUS[t.status].cls}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${STATUS[t.status].dot}`} /> {t.status}
                    </span>
                  </td>
                  <td className={`whitespace-nowrap p-4 text-right font-medium ${t.failed ? "text-on-surface-variant line-through" : "text-white"}`}>
                    {t.amount}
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
