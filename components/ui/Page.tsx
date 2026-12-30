import type { ReactNode } from "react";
import { Button } from "./Button";
import { Icon, type IconName } from "./Icon";

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div>
        <h1 className="font-display text-[32px] font-bold leading-tight tracking-[-0.02em] text-[var(--text-primary)] sm:text-[38px]">{title}</h1>
        {description ? <p className="mt-1.5 max-w-[60ch] text-[15px] leading-relaxed text-[var(--text-secondary)]">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, children, action }: { icon: IconName; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--bg-surface-hover)] text-[var(--accent-purple)]"><Icon name={icon} variant="Bold" size={28} /></span>
      <p className="mt-5 font-display text-xl font-semibold text-[var(--text-primary)]">{title}</p>
      {children ? <p className="mt-1.5 max-w-[44ch] text-[15px] leading-relaxed text-[var(--text-secondary)]">{children}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Chargement" className="divide-y divide-[var(--border-subtle)]">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="p-6"><div className="h-4 w-3/5 animate-pulse rounded-full bg-[var(--bg-surface-hover)]" /><div className="mt-3 h-3 w-1/4 animate-pulse rounded-full bg-[var(--bg-surface-hover)]" /></div>
      ))}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`overflow-hidden rounded-[24px] border border-[var(--border-subtle)] bg-white ${className}`}>{children}</section>;
}

/** Carte d'une liste : gère le chargement, l'erreur et la liste vide. */
export function ListCard<T>({ items, error, onRetry, empty, children }: {
  items: T[] | null; error: string; onRetry: () => void; empty: ReactNode; children: (items: T[]) => ReactNode;
}) {
  return (
    <Card>
      {items === null ? <ListSkeleton /> : error ? (
        <EmptyState icon="danger" title="Chargement impossible" action={<Button variant="secondary" onClick={onRetry}>Réessayer</Button>}>{error}</EmptyState>
      ) : items.length === 0 ? empty : <ul className="divide-y divide-[var(--border-subtle)]">{children(items)}</ul>}
    </Card>
  );
}

/** Feuillet de calendrier rouge, comme les dates du site public. */
export function DateTile({ date, muted }: { date: string; muted?: boolean }) {
  const d = new Date(`${date}T00:00:00Z`);
  const part = (options: Intl.DateTimeFormatOptions) => d.toLocaleDateString("fr-FR", { ...options, timeZone: "UTC" });
  return (
    <time dateTime={date} className={`flex h-[72px] w-[68px] flex-none flex-col items-center justify-center rounded-2xl ${muted ? "bg-[var(--bg-surface-hover)] text-[var(--text-secondary)]" : "bg-[var(--brand)] text-white"}`}>
      <span className="font-display text-[28px] font-bold leading-none tabular-nums">{part({ day: "2-digit" })}</span>
      <span className="mt-1 text-sm">{part({ month: "short" })}</span>
    </time>
  );
}

export function Tag({ tone = "neutral", children }: { tone?: "neutral" | "brand" | "success" | "warning"; children: ReactNode }) {
  const tones = {
    neutral: "bg-[var(--bg-surface-hover)] text-[var(--text-secondary)]",
    brand: "bg-[var(--danger-tint)] text-[var(--brand-dark)]",
    success: "bg-[var(--success-tint)] text-[var(--success)]",
    warning: "bg-[var(--warning-tint)] text-[var(--warning)]",
  };
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-[13px] font-medium ${tones[tone]}`}>{children}</span>;
}
