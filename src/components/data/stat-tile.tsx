import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/class-names";

/** Compact metric readout used on the observatory. */
export function StatTile({
  icon: Icon,
  label,
  value,
  hint,
  className,
  tone = "default",
}: {
  icon?: LucideIcon;
  label: string;
  value: React.ReactNode;
  hint?: string;
  className?: string;
  tone?: "default" | "accent";
}) {
  return (
    <div className={cn("surface-card surface-card-interactive cream-edge rounded-xl p-4", className)}>
      <div className="flex items-center gap-2 text-xs font-medium text-muted">
        {Icon && (
          <Icon
            className={cn("size-3.5 shrink-0", tone === "accent" ? "text-cream" : "text-muted")}
            aria-hidden="true"
          />
        )}
        <span>{label}</span>
      </div>
      <p className="mt-2 font-sans text-2xl font-semibold tabular-nums tracking-[-0.02em] text-ink sm:text-[26px]">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs leading-5 text-muted">{hint}</p>}
    </div>
  );
}
