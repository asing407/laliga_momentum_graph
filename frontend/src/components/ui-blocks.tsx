import type { ReactNode } from "react";
import { useEffect, useState } from "react";

export function GlassCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`glass-card rounded-2xl p-5 transition-transform hover:-translate-y-0.5 ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-end justify-between mb-5 gap-4 flex-wrap">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        {subtitle && (
          <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
        )}
      </div>
      {right}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

export function EmptyState({
  title,
  hint,
}: {
  title: string;
  hint?: string;
}) {
  return (
    <div className="glass-card rounded-2xl p-10 text-center">
      <div className="text-lg font-semibold">{title}</div>
      {hint && (
        <div className="text-sm text-muted-foreground mt-1">{hint}</div>
      )}
    </div>
  );
}

export function ErrorState({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry?: () => void;
}) {
  const msg = error instanceof Error ? error.message : "Unknown error";

  return (
    <div className="glass-card rounded-2xl p-8 text-center border border-destructive/30">
      <div className="text-destructive font-semibold">
        Could not load data
      </div>

      <div className="text-sm text-muted-foreground mt-1">{msg}</div>

      <div className="text-xs text-muted-foreground mt-3">
        Ensure the FastAPI backend is running at the configured base URL.
      </div>

      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function AnimatedNumber({
  value,
  decimals = 0,
  suffix = "",
}: {
  value?: number;
  decimals?: number;
  suffix?: string;
}) {
  const target = typeof value === "number" ? value : 0;

  const [v, setV] = useState(0);

  useEffect(() => {
    let raf = 0;

    const start = performance.now();
    const duration = 900;
    const from = 0;
    const to = target;

    const tick = (time: number) => {
      const progress = Math.min(1, (time - start) / duration);

      const eased = 1 - Math.pow(1 - progress, 3);

      setV(from + (to - from) * eased);

      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(raf);
  }, [target]);

  return (
    <span>
      {v.toFixed(decimals)}
      {suffix}
    </span>
  );
}

export function MomentumBadge({
  value,
}: {
  value?: number;
}) {
  if (typeof value !== "number") {
    return (
      <span className="font-mono text-muted-foreground">
        N/A
      </span>
    );
  }

  const up = value >= 75;

  const color = up
    ? "text-secondary"
    : value >= 50
    ? "text-warning"
    : "text-destructive";

  return (
    <span className={`font-mono font-semibold ${color}`}>
      {up ? "▲" : "▼"} {value.toFixed(1)}
    </span>
  );
}

export function FormDots({
  form,
}: {
  form: ("W" | "D" | "L")[];
}) {
  return (
    <div className="flex gap-1">
      {form.map((result, index) => (
        <span
          key={index}
          className={`h-6 w-6 rounded-full grid place-items-center text-[10px] font-bold ${
            result === "W"
              ? "bg-secondary text-black"
              : result === "D"
              ? "bg-muted-foreground/40 text-foreground"
              : "bg-destructive text-white"
          }`}
        >
          {result}
        </span>
      ))}
    </div>
  );
}

export function exportToCsv(
  filename: string,
  rows: Record<string, unknown>[]
) {
  if (!rows.length) return;

  const columns = Object.keys(rows[0]);

  const escape = (value: unknown) => {
    const str = value == null ? "" : String(value);

    return /[",\n]/.test(str)
      ? `"${str.replace(/"/g, '""')}"`
      : str;
  };

  const csv = [
    columns.join(","),
    ...rows.map((row) =>
      columns.map((column) => escape(row[column])).join(",")
    ),
  ].join("\n");

  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();

  URL.revokeObjectURL(url);
}