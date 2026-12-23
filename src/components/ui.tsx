"use client";

import { useEffect, type ReactNode } from "react";

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label={title}
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold first-letter:uppercase">{title}</h2>
          <button onClick={onClose} aria-label="Uždaryti" className="rounded-full px-3 py-1 text-2xl leading-none text-muted">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line bg-card p-4 ${className}`}>{children}</section>;
}

export function Button({
  children,
  onClick,
  variant = "primary",
  className = "",
  disabled,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "danger";
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const styles = {
    primary: "bg-accent text-white",
    ghost: "border border-line bg-transparent",
    danger: "border border-red-300 text-red-600 dark:border-red-900 dark:text-red-400",
  }[variant];
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`rounded-xl px-4 py-2.5 font-medium disabled:opacity-50 ${styles} ${className}`}>
      {children}
    </button>
  );
}

export function Stepper({ value, onChange, step = 1, min = 0, suffix = "" }: { value: number; onChange: (v: number) => void; step?: number; min?: number; suffix?: string }) {
  const label = Number.isInteger(value) ? String(value) : value.toFixed(1).replace(".", ",");
  return (
    <div className="inline-flex items-center rounded-xl border border-line">
      <button type="button" className="px-4 py-2 text-xl" onClick={() => onChange(Math.max(min, value - step))} aria-label="Mažiau">
        −
      </button>
      <span className="min-w-12 text-center font-semibold tabular-nums">
        {label}
        {suffix}
      </span>
      <button type="button" className="px-4 py-2 text-xl" onClick={() => onChange(value + step)} aria-label="Daugiau">
        +
      </button>
    </div>
  );
}

export const inputClass = "w-full rounded-xl border border-line bg-transparent px-3 py-2.5";
