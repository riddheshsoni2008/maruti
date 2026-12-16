import type { ReactNode } from "react";
import { grams, rupees } from "@/lib/format";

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
    <div className="mb-5 flex items-end justify-between gap-3">
      <div>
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

export function TableCard({ children }: { children: ReactNode }) {
  return <div className="card overflow-x-auto">{children}</div>;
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
