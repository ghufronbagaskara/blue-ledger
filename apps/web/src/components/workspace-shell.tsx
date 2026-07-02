"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { api } from "@/lib/api";
import { clearSession } from "@/lib/auth";

type NavItem = { label: string; href?: string };
const NAV: Record<string, NavItem[]> = {
  community: [
    { label: "Dashboard", href: "/community" },
    { label: "Proyek Saya", href: "/community/projects" },
    { label: "MRV Studio", href: "/community/mrv" },
    { label: "Field App", href: "/community/field" },
    { label: "Pendapatan", href: "/community/payout" },
    { label: "Misi", href: "/community/missions" },
    { label: "Copilot AI", href: "/community/copilot" },
  ],
  buyer: [
    { label: "Dashboard", href: "/buyer" },
    { label: "Marketplace", href: "/buyer/marketplace" },
    { label: "Sertifikat", href: "/buyer/certificates" },
    { label: "Laporan ESG", href: "/buyer/esg" },
  ],
  verifier: [
    { label: "Antrian Review", href: "/verifier" },
    { label: "Komparasi", href: "/verifier/compare" },
    { label: "Metodologi", href: "/verifier/methodology" },
    { label: "Audit Log", href: "/verifier/audit" },
  ],
};

const TITLE: Record<string, string> = {
  community: "Community Workspace",
  buyer: "Buyer Workspace",
  verifier: "Verifier Console",
};

type Notification = {
  id: string;
  type: string;
  payload: Record<string, string | number | null | undefined>;
  read_at: string | null;
  created_at: string;
};

export function WorkspaceShell({
  role,
  children,
  padded = true,
}: {
  role: keyof typeof NAV;
  children: React.ReactNode;
  padded?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);

  const loadNotifications = useCallback(() => {
    api("/notifications")
      .then((r) => {
        setNotifs(r.items ?? []);
        setUnread(r.unread ?? 0);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  function logout() {
    clearSession();
    router.push("/login");
  }

  async function readAll() {
    try {
      await api("/notifications/read-all", { method: "POST" });
      loadNotifications();
    } catch {
      // Non-critical workspace chrome; leave unread count as-is.
    }
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex w-full shrink-0 flex-col border-b border-border bg-surface p-4 md:min-h-screen md:w-60 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between gap-4 md:block">
          <div>
            <div className="font-display text-lg font-bold">
              Blue<span className="text-gold">Ledger</span>
            </div>
            <div className="text-xs text-muted md:mb-6">{TITLE[role]}</div>
          </div>
          <button
            onClick={logout}
            className="min-h-11 rounded-lg px-3 py-2 text-left text-sm text-muted hover:bg-surface-2 md:hidden"
          >
            Keluar
          </button>
        </div>
        <nav className="mt-4 flex gap-1 overflow-x-auto pb-1 text-sm md:mt-0 md:flex-1 md:flex-col md:overflow-visible md:pb-0">
          {NAV[role].map((item) => {
            const active = item.href === pathname;
            const cls = `whitespace-nowrap rounded-lg px-3 py-2 ${
              active ? "bg-surface-2 text-gold" : "text-muted hover:bg-surface-2"
            }`;
            return item.href ? (
              <Link key={item.label} href={item.href} className={cls}>
                {item.label}
              </Link>
            ) : (
              <span key={item.label} className={`${cls} cursor-default opacity-60`}>
                {item.label}
              </span>
            );
          })}
        </nav>
        <button
          onClick={logout}
          className="hidden rounded-lg px-3 py-2 text-left text-sm text-muted hover:bg-surface-2 md:block"
        >
          Keluar
        </button>
      </aside>
      <main className={padded ? "flex-1 p-4 md:p-8" : "flex-1"}>
        <div className="mb-5 flex justify-end">
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label="Buka notifikasi"
              className="relative flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-outline-variant bg-surface-container text-on-surface-variant transition-colors hover:border-primary/50 hover:text-primary"
            >
              <Icon name="notifications" className="text-[20px]" />
              {unread > 0 && (
                <span className="absolute -right-1 -top-1 min-w-5 rounded-full border border-background bg-primary px-1.5 py-0.5 text-center text-[10px] font-bold text-on-primary">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </button>
            {open && (
              <div className="absolute right-0 z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-outline-variant bg-surface-container shadow-2xl">
                <div className="flex items-center justify-between border-b border-outline-variant px-4 py-3">
                  <div>
                    <div className="font-headline text-sm font-semibold text-on-surface">Notifikasi</div>
                    <div className="text-xs text-on-surface-variant">{unread} belum dibaca</div>
                  </div>
                  <button
                    type="button"
                    onClick={readAll}
                    className="min-h-9 rounded-lg px-3 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
                  >
                    Tandai dibaca
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifs.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-on-surface-variant">
                      Belum ada notifikasi workflow.
                    </div>
                  ) : (
                    notifs.map((n) => (
                      <div
                        key={n.id}
                        className={`border-b border-outline-variant/60 px-4 py-3 last:border-b-0 ${
                          n.read_at ? "bg-transparent" : "bg-primary/5"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-cyan/20 bg-cyan/10 text-cyan">
                            <Icon name={n.type === "review" ? "fact_check" : "notifications"} className="text-[16px]" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium text-on-surface">
                              {String(n.payload.project ?? "Update BlueLedger")}
                            </div>
                            <div className="mt-0.5 text-xs text-on-surface-variant">
                              {n.payload.status ? `Status: ${n.payload.status}` : n.type}
                              {n.payload.note ? ` · ${n.payload.note}` : ""}
                            </div>
                            <div className="mt-1 text-[11px] text-on-surface-variant/70">
                              {n.created_at?.slice(0, 16).replace("T", " ")}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
