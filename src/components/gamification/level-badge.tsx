import { levelTitle } from "@/lib/gamification/levels";
import { cn } from "@/lib/class-names";

const SIZES = {
  sm: { wrap: "size-8 text-[13px]", meta: "text-[11px]" },
  md: { wrap: "size-11 text-base", meta: "text-xs" },
  lg: { wrap: "size-14 text-xl", meta: "text-xs" },
} as const;

/**
 * Numeric level crest. The level number is always visible text, and the badge has an
 * accessible label like"Level 3, Stargazer".
 */
export function LevelBadge({
  level,
  size = "md",
  showTitle = false,
  className,
}: {
  level: number;
  size?: keyof typeof SIZES;
  showTitle?: boolean;
  className?: string;
}) {
  const s = SIZES[size];
  const title = levelTitle(level);
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-xl border border-cream/45 bg-gradient-to-br from-cream/20 via-deep to-deep font-sans font-semibold tabular-nums text-cream shadow-[0_0_18px_-8px_rgba(196,179,102,0.6)]",
          s.wrap,
        )}
        role="img"
        aria-label={`Level ${level}, ${title}`}
      >
        <span aria-hidden="true">{level}</span>
      </span>
      {showTitle && (
        <span className="flex min-w-0 flex-col">
          <span className={cn("text-muted", s.meta)}>Level {level}</span>
          <span className="truncate font-sans text-base font-semibold text-ink">{title}</span>
        </span>
      )}
    </span>
  );
}
