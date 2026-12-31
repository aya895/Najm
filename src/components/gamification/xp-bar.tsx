import { Progress } from "@/components/ui/progress";
import type { LevelProgress } from "@/lib/gamification/levels";
import { cn } from "@/lib/class-names";

/**
 * XP progress bar toward the next level (or a custom target, used when an object needs a higher
 * level). Shows XP totals as text and gives the bar an accessible progressbar label.
 */
export function XpBar({
  progress,
  label,
  helper,
  showTotals = true,
  className,
}: {
  progress: LevelProgress;
  /** Overrides the default"Level N progress" label. */
  label?: string;
  /** Overrides the default"X XP to Level N+1" helper line. */
  helper?: string;
  showTotals?: boolean;
  className?: string;
}) {
  const barLabel = label ?? `Level ${progress.level} progress`;
  const helperText =
    helper ??
    (progress.isMaxCatalogLevel
      ? "All catalog levels reached — every object is available."
      : `${progress.xpToNextLevel} XP to Level ${progress.level + 1}`);
  return (
    <div className={cn("space-y-2", className)}>
      {showTotals && (
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="font-medium text-ink">{progress.totalXp.toLocaleString("en-GB")} XP</span>
          <span className="text-xs text-muted">
            {progress.isMaxCatalogLevel
              ? "Max catalog level"
              : `${progress.xpIntoLevel} / ${progress.xpForNextLevel} XP this level`}
          </span>
        </div>
      )}
      <Progress value={progress.progressPercent} aria-label={`${barLabel}: ${progress.progressPercent}%`} />
      <p className="text-xs text-muted" data-testid="xp-bar-helper">
        {helperText}
      </p>
    </div>
  );
}
