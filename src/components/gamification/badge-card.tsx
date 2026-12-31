import { BookOpen, CalendarDays, Compass, Orbit, Star, Sun, Telescope, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/class-names";
import type { BadgeDefinition } from "@/lib/gamification/badges";

const ICONS: Record<BadgeDefinition["icon"], LucideIcon> = {
  sun: Sun,
  compass: Compass,
  telescope: Telescope,
  orbit: Orbit,
  star: Star,
  "calendar-days": CalendarDays,
  "book-open": BookOpen,
};

/** Earned/locked badge item. Locked badges disclose how to earn them without revealing quiz answers. */
export function BadgeCard({ badge, earned }: { badge: BadgeDefinition; earned: boolean }) {
  const Icon = ICONS[badge.icon] ?? Sun;
  return (
    <li
      className={cn(
        "flex items-start gap-3 rounded-xl border p-4 transition-[transform,background-color,border-color] duration-200 ease-out hover:-translate-y-0.5",
        earned
          ? "border-cream/55 bg-cream/[0.09] shadow-[0_10px_26px_-20px_rgba(196,179,102,0.65)]"
          : "border-transparent bg-abyss/80 hover:bg-surface/70",
      )}
      data-testid={`badge-${badge.code}`}
      data-earned={earned ? "true" : "false"}
    >
      <Icon className={cn("mt-0.5 size-5 shrink-0", earned ? "text-cream" : "text-muted")} aria-hidden="true" />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className={cn("font-sans text-[15px] font-semibold", earned ? "text-ink" : "text-ink-2")}>
            {badge.name}
          </h3>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[11px] font-medium leading-4",
              earned ? "bg-cream/15 text-cream" : "text-muted",
            )}
          >
            {earned ? "Earned" : "Locked"}
          </span>
        </div>
        <p className="mt-1 text-sm leading-5 text-ink-2">{badge.description}</p>
        {!earned && <p className="mt-1.5 text-xs leading-5 text-muted">How to earn: {badge.hint}</p>}
      </div>
    </li>
  );
}
