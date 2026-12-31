"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import { cn } from "@/lib/class-names";
import { EVENT_CATEGORIES, EVENT_CATEGORY_META, type EventCategory } from "@/lib/events/types";

export type CategoryFilter = EventCategory | "all";

/**
 * Category chips with counts plus the signed-in-only"Saved" toggle.
 * Each chip is aria-pressed and shows its count as text, so state never relies on colour alone.
 */
export function EventsFilterBar({
  value,
  onChange,
  counts,
  total,
  savedOnly,
  onSavedOnlyChange,
  savedCount,
  signedIn,
  idPrefix = "events",
}: {
  value: CategoryFilter;
  onChange: (next: CategoryFilter) => void;
  counts: Record<CategoryFilter, number>;
  total: number;
  savedOnly: boolean;
  onSavedOnlyChange: (next: boolean) => void;
  savedCount: number;
  signedIn: boolean;
  idPrefix?: string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter events by category"
          className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
        >
          <Chip active={value === "all"} onClick={() => onChange("all")} testId={`${idPrefix}-category-all`}>
            All
            <span className="font-mono text-[11px] tabular-nums text-muted">{counts.all}</span>
          </Chip>
          {EVENT_CATEGORIES.map((category) => {
            const meta = EVENT_CATEGORY_META[category];
            return (
              <Chip
                key={category}
                active={value === category}
                onClick={() => onChange(category)}
                testId={`${idPrefix}-category-${category}`}
              >
                <span
                  aria-hidden="true"
                  className="inline-block size-2 rounded-full"
                  style={{ backgroundColor: meta.accent }}
                />
                {meta.plural}
                <span className="font-mono text-[11px] text-muted">{counts[category]}</span>
              </Chip>
            );
          })}
        </div>

        {signedIn && (
          <button
            type="button"
            aria-pressed={savedOnly}
            onClick={() => onSavedOnlyChange(!savedOnly)}
            data-testid={`${idPrefix}-saved-toggle`}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-cyan sm:min-h-10",
              savedOnly
                ? "border border-cream/55 bg-cream/12 text-cream"
                : "bg-abyss/50 text-ink-2 hover:bg-abyss/80 hover:text-ink",
            )}
          >
            {savedOnly ? (
              <BookmarkCheck className="size-4" aria-hidden="true" />
            ) : (
              <Bookmark className="size-4" aria-hidden="true" />
            )}
            Saved only
            <span className="font-mono text-[11px] text-muted">{savedCount}</span>
          </button>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {total} events match the current filters.
      </p>
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
  testId,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  testId: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      data-testid={testId}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-cyan sm:min-h-10",
        active ? "bg-cyan/15 text-ink" : "bg-abyss/50 text-ink-2 hover:bg-abyss/80 hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

/** Count events per category for chip badges. */
export function countEventsByCategory(events: readonly { category: EventCategory }[]): Record<CategoryFilter, number> {
  const counts = { all: events.length } as Record<CategoryFilter, number>;
  for (const category of EVENT_CATEGORIES) counts[category] = 0;
  for (const event of events) counts[event.category] += 1;
  return counts;
}
