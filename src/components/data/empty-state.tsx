import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/class-names";

/** Empty state with optional icon, explanation and action links/buttons. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  compact = false,
}: {
  icon?: LucideIcon;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl bg-abyss text-center",
        compact ? "gap-2 px-5 py-7" : "gap-3 px-6 py-12",
        className,
      )}
    >
      {Icon && <Icon className="size-5 text-muted" aria-hidden="true" />}
      <div className="max-w-md space-y-1">
        <h3 className="font-sans text-base font-semibold text-ink">{title}</h3>
        {description && <p className="text-sm leading-6 text-ink-2">{description}</p>}
      </div>
      {action && <div className="mt-2 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}

/** Inline error panel with a retry button; replaces infinite spinners for failed fetches. */
export function ErrorState({
  title = "Could not load this view",
  message,
  onRetry,
  retryLabel = "Try again",
  className,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}) {
  return (
    <div role="alert" className={cn("rounded-xl bg-danger/10 p-5 text-sm text-danger", className)}>
      <p className="font-sans text-base font-semibold text-ink">{title}</p>
      <p className="mt-1 leading-6">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex min-h-11 items-center justify-center rounded-lg bg-[#0D2839] px-4 text-sm font-medium text-ink transition-colors hover:bg-[#123a4f] focus-visible:outline-2 focus-visible:outline-cyan"
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
}
