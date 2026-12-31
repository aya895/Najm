import { cn } from "@/lib/class-names";

/**
 * Circular score display (SVG, no animation dependency). The numeric score is always rendered as
 * text in the centre and mirrored in an accessible label, so the ring is decoration only.
 */
export function ScoreRing({
  score,
  outOf,
  passed,
  size = 112,
  label,
  className,
}: {
  score: number;
  outOf: number;
  /** When provided, the ring turns success/danger-coloured; otherwise it uses the iris accent. */
  passed?: boolean;
  size?: number;
  /** Accessible description, e.g."Quiz score". */
  label?: string;
  className?: string;
}) {
  const safeOutOf = Math.max(1, outOf);
  const fraction = Math.min(1, Math.max(0, score / safeOutOf));
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = circumference * fraction;
  const tone = passed == null ? "#538dca" : passed ? "#79d1ad" : "#eb8497";
  return (
    <div
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={label ? `${label}: ${score} out of ${outOf}` : `${score} out of ${outOf}`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(140,164,202,0.18)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={tone}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center leading-none" aria-hidden="true">
        <span className="font-display text-2xl font-semibold text-ink">
          {score}
          <span className="text-base font-medium text-muted">/{safeOutOf}</span>
        </span>
      </span>
    </div>
  );
}
