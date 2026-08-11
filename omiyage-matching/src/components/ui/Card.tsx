import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`card-soft ${className}`}>{children}</div>;
}

export function Chip({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "primary" | "accent" | "neutral" | "warn" | "danger";
}) {
  const tones: Record<string, string> = {
    primary: "bg-primary-50 text-primary-700",
    accent: "bg-accent-50 text-accent-600",
    neutral: "bg-gray-100 text-gray-600",
    warn: "bg-amber-50 text-amber-700",
    danger: "bg-red-50 text-red-600",
  };
  return <span className={`chip ${tones[tone]}`}>{children}</span>;
}

export function StarRating({ value, size = 16 }: { value: number; size?: number }) {
  const full = Math.round(value);
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`5点中${value.toFixed(1)}点`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          style={{ fontSize: size }}
          className={n <= full ? "text-primary" : "text-gray-200"}
          aria-hidden
        >
          ★
        </span>
      ))}
      <span className="ml-1 text-xs font-bold text-gray-500">{value.toFixed(1)}</span>
    </span>
  );
}
