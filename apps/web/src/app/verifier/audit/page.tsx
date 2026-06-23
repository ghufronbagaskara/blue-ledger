"use client";

import { useCallback, useEffect, useState } from "react";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";
import { api } from "@/lib/api";

/* Phase 6 — audit log + tamper-evident ledger + deforestation alerts. */

type AuditRow = { action: string; entity: string; actor: string | null; meta: Record<string, unknown>; at: string };
type LedgerRow = { seq: number; entity: string; action: string; hash: string; at: string };
type Alert = { id: string; project: string; type: string; severity: string; delta: number; status: string; at: string };
type Chain = { intact: boolean; events: number; broken_at: number | null };

const when = (s: string) => (s ? s.slice(0, 16).replace("T", " ") : "—");

export default function AuditPage() {
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [ledger, setLedger] = useState<LedgerRow[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [chain, setChain] = useState<Chain | null>(null);
  const [msg, setMsg] = useState("");

  const load = useCallback(() => {
    api("/verifier/audit").then((d) => { setAudit(d.audit); setLedger(d.ledger); }).catch(() => {});
    api("/verifier/alerts").then(setAlerts).catch(() => {});
    api("/registry/ledger/verify").then(setChain).catch(() => {});
  }, []);
  useEffect(load, [load]);

  async function scan() {
    setMsg("Memindai time-series…");
    try {
      const r = await api("/verifier/alerts/scan", { method: "POST" });
      setMsg(`✓ Pindai selesai — ${r.new_alerts} alert baru (ambang ${r.threshold_pct}%).`);
      load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Gagal");
    }
  }

  return (
    <WorkspaceShell role="verifier">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h2 className="font-headline text-2xl font-semibold text-on-surface">Audit Log &amp; Integritas</h2>
        {chain && (
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm ${chain.intact ? "border-cyan/30 bg-cyan/10 text-cyan" : "border-rose-500/30 bg-rose-500/10 text-rose-400"}`}>
            <Icon name={chain.intact ? "verified_user" : "gpp_bad"} className="text-[16px]" />
            Hash-chain {chain.intact ? "utuh" : `rusak @${chain.broken_at}`} · {chain.events} event
          </span>
        )}
      </div>

      {/* Alerts */}
      <div className="mb-8 rounded-xl border border-outline-variant bg-surface-container-high p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-headline font-semibold text-on-surface">
            <Icon name="warning" className="text-amber-400" /> Alert Deforestasi
          </h3>
          <button onClick={scan} className="flex items-center gap-1 rounded-lg border border-outline-variant px-3 py-1.5 text-sm text-on-surface-variant hover:border-primary hover:text-primary">
            <Icon name="radar" className="text-[16px]" /> Pindai
          </button>
        </div>
        {msg && <p className="mb-3 text-xs text-cyan">{msg}</p>}
        {alerts.length ? (
          <div className="flex flex-col gap-2">
            {alerts.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-sm">
                <span className="flex items-center gap-2 text-on-surface">
                  <span className={`h-2 w-2 rounded-full ${a.severity === "high" ? "bg-rose-400" : "bg-amber-400"}`} />
                  {a.project}
                </span>
                <span className="flex items-center gap-3 text-xs text-on-surface-variant">
                  <span className="capitalize">{a.type} · {a.severity}</span>
                  <span className="font-mono text-amber-300">−{a.delta}%</span>
                  <span className="rounded border border-outline-variant px-1.5 py-0.5">{a.status}</span>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-on-surface-variant">Tidak ada alert terbuka.</p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Audit log */}
        <div className="rounded-xl border border-outline-variant bg-surface-container-high p-6">
          <h3 className="mb-4 font-headline font-semibold text-on-surface">Aktivitas Verifier</h3>
          <div className="flex flex-col gap-2 text-sm">
            {audit.length === 0 && <p className="text-on-surface-variant">Belum ada aktivitas.</p>}
            {audit.map((a, i) => (
              <div key={i} className="flex items-start justify-between gap-3 border-b border-outline-variant/40 pb-2">
                <div>
                  <span className="font-mono text-xs text-cyan">{a.action}</span>
                  <span className="ml-2 text-on-surface-variant">{String(a.meta.project ?? a.entity)}</span>
                  {a.meta.to ? <span className="ml-1 text-on-surface">→ {String(a.meta.to)}</span> : null}
                </div>
                <div className="shrink-0 text-right text-[10px] text-on-surface-variant">
                  <div>{a.actor ?? "—"}</div>
                  <div>{when(a.at)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Ledger chain */}
        <div className="rounded-xl border border-outline-variant bg-surface-container-high p-6">
          <h3 className="mb-4 font-headline font-semibold text-on-surface">Hash-Chain Registry</h3>
          <div className="flex flex-col gap-2 text-sm">
            {ledger.length === 0 && <p className="text-on-surface-variant">Belum ada event.</p>}
            {ledger.map((l) => (
              <div key={l.seq} className="flex items-center justify-between gap-3 border-b border-outline-variant/40 pb-2">
                <div className="min-w-0">
                  <span className="font-mono text-xs text-on-surface-variant">#{l.seq}</span>
                  <span className="ml-2 text-on-surface">{l.action}</span>
                  <span className="ml-1 text-xs text-on-surface-variant">({l.entity})</span>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-cyan/70">{l.hash?.slice(0, 12)}…</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
