"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";
import { Modal } from "@/components/ui";
import { api } from "@/lib/api";

/* Ported from Stitch scr_review. Wired to /verifier/queue + the review state
   machine (/projects/{id}/review). Falls back to nothing when empty. */

type Row = {
  id: string; name: string; status: string; community: string; area_ha: number | null;
  tco2e: number | null; ndvi: number | null; health: string | null;
  confidence: string; sla_hours: number; sla_urgent: boolean;
};

const STATUS_LABEL: Record<string, { label: string; tone: string }> = {
  submitted: { label: "Baru", tone: "bg-slate-800 text-slate-300 border-transparent" },
  under_review: { label: "Dalam Review", tone: "bg-blue-950/40 text-blue-300 border-blue-900/50" },
  monitoring: { label: "Monitoring", tone: "bg-cyan-950/40 text-cyan-300 border-cyan-900/50" },
};

// status -> allowed actions
const ACTIONS: Record<string, { decision: string; label: string; icon: string; primary?: boolean }[]> = {
  submitted: [
    { decision: "start_review", label: "Mulai Review", icon: "play_arrow", primary: true },
    { decision: "reject", label: "Tolak", icon: "close" },
  ],
  under_review: [
    { decision: "approve", label: "Setujui", icon: "check", primary: true },
    { decision: "request_changes", label: "Minta Revisi", icon: "edit" },
    { decision: "reject", label: "Tolak", icon: "close" },
  ],
  monitoring: [{ decision: "approve", label: "Verifikasi", icon: "verified", primary: true }],
};

const num = (n: number | null, d = 1) => (n == null ? "—" : n.toLocaleString("id-ID", { maximumFractionDigits: d }));

export default function ReviewQueue() {
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [pending, setPending] = useState<{ id: string; decision: string; label: string } | null>(null);
  const [note, setNote] = useState("");

  const load = useCallback(() => {
    api("/verifier/queue").then(setRows).catch((e) => setMsg(e.message));
  }, []);
  useEffect(load, [load]);

  async function act(id: string, decision: string, reviewNote = "") {
    setBusy(id + decision);
    setMsg("");
    try {
      const r = await api(`/projects/${id}/review`, {
        method: "POST",
        body: JSON.stringify({ decision, note: reviewNote || undefined }),
      });
      setMsg(`✓ ${decision} → status: ${r.status}`);
      load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Gagal");
    } finally {
      setBusy("");
    }
  }

  function choose(id: string, decision: string, label: string) {
    if (decision === "reject" || decision === "request_changes") {
      setPending({ id, decision, label });
      setNote("");
      return;
    }
    act(id, decision);
  }

  return (
    <WorkspaceShell role="verifier">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="mb-2 font-headline text-3xl font-semibold tracking-tight text-on-surface">
            Antrian Review Proyek
          </h2>
          <p className="max-w-2xl text-sm text-on-surface-variant">
            Tinjau dan validasi klaim karbon dari komunitas mitra. State machine:
            submitted → under_review → verified/rejected.
          </p>
        </div>
        <button onClick={load} className="flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container-high px-4 py-2 text-sm font-medium transition-colors hover:border-primary hover:text-primary">
          <Icon name="refresh" className="text-[18px]" /> Muat Ulang
        </button>
      </div>

      {msg && <div className="mb-4 rounded-lg border border-cyan/20 bg-cyan/10 px-4 py-2 text-sm text-cyan">{msg}</div>}

      <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-high/30 shadow-2xl backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-high/80 text-xs uppercase tracking-wider text-on-surface-variant">
                <th className="px-6 py-4 font-semibold">Proyek &amp; Komunitas</th>
                <th className="px-6 py-4 font-semibold">Luas / tCO₂e</th>
                <th className="px-6 py-4 font-semibold">Keyakinan</th>
                <th className="px-6 py-4 font-semibold">SLA / Status</th>
                <th className="px-6 py-4 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {rows.map((r) => {
                const st = STATUS_LABEL[r.status] ?? { label: r.status, tone: "bg-slate-800 text-slate-300" };
                return (
                  <tr key={r.id} className="group transition-colors hover:bg-surface/40">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <Link href={`/verifier/compare?pid=${r.id}`} className="text-sm font-medium text-on-surface transition-colors group-hover:text-primary">
                          {r.name}
                        </Link>
                        <span className="mt-1 flex items-center gap-1 text-xs text-on-surface-variant">
                          <Icon name="group" className="text-[14px]" /> {r.community}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1 font-mono">
                        <span className="text-sm text-cyan-100">{num(r.area_ha)} ha</span>
                        <span className="text-xs text-cyan-200/70">{num(r.tco2e, 0)} tCO₂e</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {r.confidence === "high" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-800/50 bg-cyan-950/50 px-2.5 py-1 text-xs font-medium text-cyan-300">
                          <Icon name="verified" className="text-[14px]" /> Tinggi
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-high px-2.5 py-1 text-xs font-medium text-on-surface-variant">
                          <Icon name="check_circle" className="text-[14px]" /> Standar
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1.5">
                        <span className={`flex items-center gap-1 text-xs ${r.sla_urgent ? "font-medium text-amber-400" : "text-on-surface-variant"}`}>
                          <Icon name={r.sla_urgent ? "warning" : "schedule"} className="text-[14px]" />
                          Sisa: {num(r.sla_hours)} jam
                        </span>
                        <span className={`inline-flex w-fit items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${st.tone}`}>
                          {st.label}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap justify-end gap-2">
                        {(ACTIONS[r.status] ?? []).map((a) => (
                          <button
                            key={a.decision}
                            onClick={() => choose(r.id, a.decision, a.label)}
                            disabled={!!busy}
                            className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm transition-all active:scale-95 disabled:opacity-50 ${
                              a.primary
                                ? "bg-primary font-bold text-on-primary hover:bg-primary-fixed"
                                : "border border-outline-variant text-on-surface-variant hover:border-rose-500/50 hover:text-rose-400"
                            }`}
                          >
                            <Icon name={a.icon} className="text-[16px]" /> {a.label}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-sm text-on-surface-variant">
                    Antrian kosong — tidak ada proyek menunggu review.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={!!pending}
        onClose={() => setPending(null)}
        title={pending?.label ?? "Catatan review"}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!pending || !note.trim()) return;
            act(pending.id, pending.decision, note.trim()).then(() => setPending(null));
          }}
        >
          <label className="block">
            <span className="mb-1 block text-sm text-on-surface-variant">
              Alasan untuk komunitas
            </span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              className="w-full rounded-xl border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface outline-none focus:border-primary"
              placeholder="Contoh: bukti GPS belum cukup rapat untuk memvalidasi area klaim."
              required
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPending(null)}
              className="min-h-11 rounded-lg border border-outline-variant px-4 text-sm text-on-surface-variant hover:text-on-surface"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!note.trim() || !!busy}
              className="min-h-11 rounded-lg bg-primary px-4 text-sm font-bold text-on-primary disabled:opacity-50"
            >
              Kirim Keputusan
            </button>
          </div>
        </form>
      </Modal>
    </WorkspaceShell>
  );
}
