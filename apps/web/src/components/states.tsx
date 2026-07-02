/* Standard loading / empty / error placeholders so every page degrades the
   same way. `api()` throws on non-2xx — catch and render <ErrorState>. */

import { Icon } from "./icon";

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-surface-variant/40 ${className}`} />;
}

export function EmptyState({
  icon = "inbox",
  title,
  hint,
  action,
}: {
  icon?: string;
  title: string;
  hint?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-outline-variant bg-surface/40 px-6 py-16 text-center">
      <Icon name={icon} className="text-4xl text-on-surface-variant/60" />
      <div className="font-headline text-lg font-bold text-on-surface">{title}</div>
      {hint && <div className="max-w-sm text-sm text-on-surface-variant">{hint}</div>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-rose-500/20 bg-rose-500/5 px-6 py-12 text-center">
      <Icon name="error" className="text-3xl text-rose-400" />
      <div className="text-sm text-on-surface-variant">{message ?? "Gagal memuat data."}</div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="rounded-lg border border-outline px-4 py-2 text-sm text-on-surface transition-colors hover:bg-surface-variant/30"
        >
          Coba lagi
        </button>
      )}
    </div>
  );
}
