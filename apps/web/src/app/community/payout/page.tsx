"use client";

import { useCallback, useEffect, useState } from "react";
import { AreaTrend } from "@/components/charts";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";
import { api } from "@/lib/api";
import { Modal } from "@/components/ui";
import { ErrorState, Skeleton } from "@/components/states";

/* Ported from Stitch scr_payout. Hero numbers, transactions, withdrawal modal,
   and revenue chart are wired to /community/wallet + /community/payout. */

const METHODS = [
  { name: "Bank BCA", masked: "**** **** 8921", badge: "Utama", logo: "BCA", logoBg: "bg-blue-900", dim: false },
  { name: "Bank Mandiri", masked: "**** **** 3342", logo: "MANDIRI", logoBg: "bg-blue-500", dim: true },
  { name: "GoPay", masked: "+62 812 **** 992", logo: "GoPay", logoBg: "bg-[#00AED6]", dim: true },
];

type Tx = {
  date: string; desc: string; icon: string; iconTone: "neutral" | "gold" | "error";
  ref: string; status: "Berhasil" | "Diproses" | "Gagal"; amount: string; failed?: boolean;
};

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
  const [modal, setModal] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("Bank BCA");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    setErr("");
    api("/community/wallet")
      .then(setW)
      .catch((e) => setErr(e instanceof Error ? e.message : "Gagal memuat wallet"));
  }, []);
  useEffect(() => {
    // Initial wallet hydration from the API.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function withdraw() {
    const max = w?.balance ?? 0;
    const requested = Number(amount.replace(/\D/g, ""));
    if (!requested) {
      setMsg("Masukkan jumlah penarikan.");
      return;
    }
    if (requested > max) {
      setMsg(`Saldo tidak cukup. Maksimum Rp ${rp(max)}.`);
      return;
    }
    setBusy(true);
    setMsg("");
    try {
      await api("/community/payout", { method: "POST", body: JSON.stringify({ amount: requested, method, simulate: true }) });
      setModal(false);
      setAmount("");
      load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Gagal mengajukan penarikan");
    } finally {
      setBusy(false);
    }
  }

  if (err) return <WorkspaceShell role="community"><ErrorState message={err} onRetry={load} /></WorkspaceShell>;
  if (!w) {
    return (
      <WorkspaceShell role="community">
        <div className="space-y-6" aria-busy="true" aria-live="polite">
          <Skeleton className="h-64" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Skeleton className="h-80 lg:col-span-2" />
            <Skeleton className="h-80" />
          </div>
        </div>
      </WorkspaceShell>
    );
  }

  const balance = rp(w.balance);
  const pending = rp(w.pending);
  const withdrawn = rp(w.withdrawn);
  const txns: Tx[] = w.txns.map(toTx);
  const chart = w.txns
    .filter((t) => t.kind === "sale")
    .slice()
    .reverse()
    .map((t) => ({ month: t.date.slice(5, 10), amount: t.amount })) ?? [];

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
                onClick={() => {
                  setMsg("");
                  setAmount(String(Math.floor(w?.balance ?? 0)));
                  setModal(true);
                }}
                disabled={busy}
                className="flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-bold text-on-primary shadow-[0_0_15px_rgba(212,175,55,0.3)] transition-all hover:bg-primary-fixed active:scale-95 disabled:opacity-50"
              >
                <Icon name="payments" /> Ajukan Penarikan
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
            {chart.length ? (
              <AreaTrend
                data={chart}
                x="month"
                y="amount"
                height={250}
                unit="IDR"
                yTickFormatter={(v) => `${Math.round(v / 1_000_000)}M`}
              />
            ) : (
              <div className="flex min-h-[250px] w-full items-center justify-center rounded-xl border border-dashed border-outline-variant text-center text-sm text-on-surface-variant">
                Belum ada transaksi penjualan real.
              </div>
            )}
          </div>
        </div>

        <Modal open={modal} onClose={() => !busy && setModal(false)} title="Ajukan Penarikan">
          <div className="space-y-4">
            <div>
              <label htmlFor="withdraw-amount" className="mb-1 block text-sm font-medium text-on-surface">
                Jumlah penarikan
              </label>
              <div className="flex rounded-xl border border-outline-variant bg-surface">
                <span className="flex items-center px-3 text-sm text-on-surface-variant">Rp</span>
                <input
                  id="withdraw-amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  inputMode="numeric"
                  aria-describedby="withdraw-help"
                  className="min-h-11 flex-1 bg-transparent px-2 text-on-surface outline-none"
                />
              </div>
              <p id="withdraw-help" className="mt-1 text-xs text-on-surface-variant">
                Saldo tersedia Rp {rp(w?.balance ?? 0)}. Demo akan langsung menandai payout sebagai berhasil.
              </p>
            </div>
            <div>
              <label htmlFor="withdraw-method" className="mb-1 block text-sm font-medium text-on-surface">
                Metode
              </label>
              <select
                id="withdraw-method"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-on-surface outline-none focus:border-primary"
              >
                {METHODS.map((m) => <option key={m.name}>{m.name}</option>)}
              </select>
            </div>
            {msg && <p role="alert" className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{msg}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModal(false)}
                disabled={busy}
                className="min-h-11 rounded-xl border border-outline px-4 text-sm text-on-surface-variant hover:bg-surface-container disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={withdraw}
                disabled={busy}
                className="min-h-11 rounded-xl bg-primary px-4 text-sm font-bold text-on-primary hover:bg-primary-fixed disabled:opacity-50"
              >
                {busy ? "Memproses..." : "Ajukan"}
              </button>
            </div>
          </div>
        </Modal>

        <div className="glass-panel flex flex-col rounded-xl border border-outline p-6">
          <div className="mb-6 flex items-center justify-between">
            <h3 className="font-headline text-lg font-semibold text-white">Metode Penarikan</h3>
            <button aria-label="Tambah metode penarikan" className="text-primary transition-colors hover:text-white">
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
              {txns.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-sm text-on-surface-variant">
                    Belum ada transaksi. Penjualan kredit dan payout akan muncul di sini.
                  </td>
                </tr>
              )}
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
