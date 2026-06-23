"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearSession } from "@/lib/auth";

type NavItem = { label: string; href?: string };
const NAV: Record<string, NavItem[]> = {
  community: [
    { label: "Dashboard", href: "/community" },
    { label: "Proyek Saya", href: "/community/projects" },
    { label: "MRV Studio", href: "/community/mrv" },
    { label: "Field App" },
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

  function logout() {
    clearSession();
    router.push("/login");
  }

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-60 flex-col border-r border-border bg-surface p-4">
        <div className="font-display text-lg font-bold">
          Blue<span className="text-gold">Ledger</span>
        </div>
        <div className="mb-6 text-xs text-muted">{TITLE[role]}</div>
        <nav className="flex flex-1 flex-col gap-1 text-sm">
          {NAV[role].map((item) => {
            const active = item.href === pathname;
            const cls = `rounded-lg px-3 py-2 ${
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
          className="rounded-lg px-3 py-2 text-left text-sm text-muted hover:bg-surface-2"
        >
          Keluar
        </button>
      </aside>
      <main className={padded ? "flex-1 p-8" : "flex-1"}>{children}</main>
    </div>
  );
}
