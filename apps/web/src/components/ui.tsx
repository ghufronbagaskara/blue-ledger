"use client";

/* Patterns repeated across 3+ screens, extracted: status Badge, StatCard,
   Modal. Deliberately not a full design system — one-off blocks stay inline. */

import { AnimatePresence, motion } from "framer-motion";
import { Icon } from "./icon";

const TONES = {
  gold: "border-primary/30 bg-primary/10 text-primary",
  cyan: "border-cyan/30 bg-cyan/10 text-cyan",
  green: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  rose: "border-rose-500/20 bg-rose-500/10 text-rose-400",
  amber: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  slate: "border-outline bg-surface-variant/30 text-on-surface-variant",
} as const;
export type Tone = keyof typeof TONES;

export function Badge({
  children,
  tone = "slate",
  icon,
}: {
  children: React.ReactNode;
  tone?: Tone;
  icon?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONES[tone]}`}
    >
      {icon && <Icon name={icon} className="text-[14px]" />}
      {children}
    </span>
  );
}

export function StatCard({
  icon,
  label,
  value,
  foot,
  tone = "cyan",
  glow = false,
}: {
  icon: string;
  label: string;
  value: React.ReactNode;
  foot?: React.ReactNode;
  tone?: "cyan" | "gold";
  glow?: boolean;
}) {
  const accent = tone === "gold" ? "text-primary" : "text-cyan";
  const halo = tone === "gold" ? "bg-primary/10" : "bg-cyan/10";
  return (
    <motion.div
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.99 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      className={`glass-panel relative overflow-hidden rounded-2xl border border-white/5 p-5 ${
        glow ? "shadow-[0_0_20px_rgba(212,175,55,0.08)]" : ""
      }`}
    >
      <div className={`absolute -right-4 -top-4 h-16 w-16 rounded-full blur-xl ${halo}`} />
      <div className="mb-2 flex items-center gap-2 text-sm text-on-surface-variant">
        <Icon name={icon} className={`text-[18px] ${accent}`} />
        {label}
      </div>
      <div className="font-headline text-2xl font-bold text-on-surface">{value}</div>
      {foot && <div className="mt-1 text-xs text-on-surface-variant">{foot}</div>}
    </motion.div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            onClick={(e: React.MouseEvent) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 240, damping: 24 }}
            className="w-full max-w-md rounded-2xl border border-outline-variant bg-surface-container p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-headline text-lg font-bold text-on-surface">{title}</h3>
              <button
                onClick={onClose}
                aria-label="Tutup"
                className="text-on-surface-variant transition-colors hover:text-on-surface"
              >
                <Icon name="close" />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
