import { cn } from "@/lib/utils";

interface RatingRingProps {
  value: number | null | undefined;
  size?: number;
  strokeWidth?: number;
  className?: string;
  showLabel?: boolean;
}

export function ratingColor(value: number): string {
  if (value >= 80) return "var(--rating-high)";
  if (value >= 60) return "var(--rating-mid)";
  if (value >= 40) return "var(--rating-low)";
  return "var(--rating-bad)";
}

/** Circular 0–100 score indicator; renders an empty dashed ring when there is no rating. */
export function RatingRing({ value, size = 40, strokeWidth = 3.5, className, showLabel = true }: RatingRingProps) {
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const has = typeof value === "number" && Number.isFinite(value);
  const pct = has ? Math.max(0, Math.min(100, value)) : 0;
  const dash = (pct / 100) * c;
  const fontSize = size * 0.3;

  return (
    <div
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={has ? `Rating ${value} out of 100` : "Not rated yet"}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted"
          strokeDasharray={has ? undefined : "2 3"}
        />
        {has && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={ratingColor(pct)}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${c - dash}`}
            className="transition-[stroke-dasharray] duration-500 ease-out"
          />
        )}
      </svg>
      {showLabel && (
        <span
          className={cn("absolute font-semibold tabular-nums leading-none", !has && "text-muted-foreground")}
          style={{ fontSize }}
        >
          {has ? value : "–"}
        </span>
      )}
    </div>
  );
}
