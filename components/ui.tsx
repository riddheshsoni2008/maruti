import type { ReactNode } from "react";
import Link from "next/link";
import type { GhatLevel } from "@/lib/calc";
import { grams, niceMonth, rupees } from "@/lib/format";

export function PageTitle({
  title,
  hint,
  right,
}: {
  title: string;
  hint?: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      </div>
      {right}
    </div>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="mt-8 mb-3 text-sm font-medium text-muted">{children}</h2>
  );
}

/**
 * A balance is "out minus in": positive means they owe me (to receive),
 * negative means I owe them (to pay).
 */
export function Balance({
  value,
  unit,
  withLabel = true,
}: {
  value: number;
  unit: "gold" | "money";
  withLabel?: boolean;
}) {
  if (value === 0) return <span className="text-muted">—</span>;
  const text = unit === "gold" ? grams(value) : rupees(value);
  return (
    <span className={value > 0 ? "text-pos" : "text-neg"}>
      <span className="font-medium tabular-nums">{text}</span>
      {withLabel && (
        <span className="ml-1.5 text-xs">
          {value > 0 ? "to receive" : "to pay"}
        </span>
      )}
    </span>
  );
}

export function Stat({
  label,
  children,
  sub,
  className = "",
}: {
  label: string;
  children: ReactNode;
  sub?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`card p-4 ${className}`}>
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1.5 text-xl font-semibold tracking-tight tabular-nums">
        {children}
      </div>
      {sub && <div className="mt-1 text-xs text-muted">{sub}</div>}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="card px-4 py-10 text-center text-sm text-muted">
      {children}
    </div>
  );
}

export function TableCard({
  children,
  label = "Data table",
}: {
  children: ReactNode;
  label?: string;
}) {
  return (
    <div
      className="card overflow-x-auto"
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      {children}
    </div>
  );
}

export function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="skeleton h-[88px]" />
        <div className="skeleton h-[88px]" />
        <div className="skeleton hidden h-[88px] sm:block" />
      </div>
      <div className="skeleton mt-6 h-64" />
    </div>
  );
}

export function DirTag({ dir, out, inn }: { dir: "out" | "in"; out: string; inn: string }) {
  return (
    <span
      className={`inline-block rounded-md px-2 py-0.5 text-xs whitespace-nowrap ${
        dir === "out" ? "bg-accent-soft text-accent" : "bg-subtle text-text"
      }`}
    >
      {dir === "out" ? out : inn}
    </span>
  );
}

function shiftMonth(ym: string, by: number): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
}

/** ← Dec 2026 → links for pages that show one month (`?m=2026-12`). */
export function MonthNav({
  path,
  month,
  thisMonth,
}: {
  path: string;
  month: string;
  thisMonth: string;
}) {
  return (
    <div className="flex items-center gap-1 print:hidden">
      <Link
        href={`${path}?m=${shiftMonth(month, -1)}`}
        className="btn-quiet"
        aria-label="Previous month"
      >
        ←
      </Link>
      <span className="min-w-24 text-center text-sm font-medium">
        {niceMonth(month)}
      </span>
      {month < thisMonth ? (
        <Link
          href={`${path}?m=${shiftMonth(month, 1)}`}
          className="btn-quiet"
          aria-label="Next month"
        >
          →
        </Link>
      ) : (
        <span className="w-8" />
      )}
    </div>
  );
}

const LEVEL_BAR: Record<GhatLevel, string> = {
  ok: "bg-pos",
  amber: "bg-warn",
  red: "bg-neg",
};

/** How much of the ghat limit is used. Green, amber above 80%, red when over. */
export function GhatBar({
  ghatMg,
  limitMg,
  level,
}: {
  ghatMg: number;
  limitMg: number;
  level: GhatLevel;
}) {
  const pct =
    limitMg > 0
      ? Math.min(100, Math.round((ghatMg * 100) / limitMg))
      : ghatMg > 0
        ? 100
        : 0;
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-subtle"
      role="img"
      aria-label={`Ghat ${ghatMg} mg of ${limitMg} mg`}
    >
      <div className={`h-full rounded-full ${LEVEL_BAR[level]}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function LevelTag({ level }: { level: GhatLevel }) {
  if (level === "ok") return null;
  return (
    <span
      className={`inline-block rounded-md px-2 py-0.5 text-xs whitespace-nowrap ${
        level === "red" ? "bg-neg-soft text-neg" : "bg-warn-soft text-warn"
      }`}
    >
      {level === "red" ? "Ghat over limit" : "Ghat near limit"}
    </span>
  );
}

/** A coloured strip for something that needs attention. */
export function Notice({
  level,
  children,
}: {
  level: "amber" | "red" | "info";
  children: ReactNode;
}) {
  const colour =
    level === "red"
      ? "border-neg bg-neg-soft"
      : level === "amber"
        ? "border-warn bg-warn-soft"
        : "border-accent bg-accent-soft";
  return (
    <div className={`rounded-lg border-l-4 px-4 py-3 text-sm ${colour}`}>
      {children}
    </div>
  );
}

/** Label on the left, number on the right. */
export function Line({
  label,
  children,
  strong = false,
}: {
  label: ReactNode;
  children: ReactNode;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex items-baseline justify-between gap-4 py-1.5 text-sm ${
        strong ? "border-t border-border pt-2.5 font-semibold" : ""
      }`}
    >
      <span className={strong ? "" : "text-muted"}>{label}</span>
      <span className="tabular-nums whitespace-nowrap">{children}</span>
    </div>
  );
}
