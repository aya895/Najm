"use client";

import * as React from "react";
import { LibraryBig, RotateCcw, Search, X } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/class-names";
import {
  buildCatalogQuery,
  EMPTY_CATALOG_FILTERS,
  selectCatalogCards,
  type CatalogFilters,
  type CategoryFilter,
  type StatusFilter,
} from "../filters";
import type { PublicCatalogObject } from "../public";
import { CATEGORY_META, OBJECT_CATEGORIES, type CatalogImageCredit } from "../types";
import { CategoryIcon } from "./category-chip";
import { ObjectCard } from "./object-card";

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "available", label: "Available" },
  { value: "locked", label: "Locked" },
  { value: "unlocked", label: "Unlocked" },
];

export type CatalogExplorerProps = {
  objects: PublicCatalogObject[];
  credits: Record<string, CatalogImageCredit>;
  level: number;
  /** Current signed-in user's total XP (or 0 for guests). */
  totalXp?: number;
  unlockedIds: string[];
  bestScores: Record<string, number>;
  initialFilters: CatalogFilters;
  /** Optional: when true, shows a note that progress is not being saved. */
  isGuest?: boolean;
};

/**
 * Interactive catalog: search, category chips with faceted counts, status filter and the grid of
 * cards in their three distinct states. Filters are mirrored into the URL query string so views
 * are shareable and survive refresh.
 */
export function CatalogExplorer({
  objects,
  credits,
  level,
  totalXp = 0,
  unlockedIds,
  bestScores,
  initialFilters,
}: CatalogExplorerProps) {
  const [filters, setFilters] = React.useState<CatalogFilters>(initialFilters);
  const unlockedSet = React.useMemo(() => new Set(unlockedIds), [unlockedIds]);

  const { cards, categoryCounts, statusCounts } = React.useMemo(
    () => selectCatalogCards(objects, level, unlockedSet, filters, (category) => CATEGORY_META[category].label),
    [objects, level, unlockedSet, filters],
  );

  // Keep filters shareable without triggering a server round-trip on every keystroke.
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const target = `${window.location.pathname}${buildCatalogQuery(filters)}`;
    const current = `${window.location.pathname}${window.location.search}`;
    if (target !== current) window.history.replaceState(window.history.state, "", target);
  }, [filters]);

  const update = React.useCallback((patch: Partial<CatalogFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const hasActiveFilters = filters.q.trim() !== "" || filters.category !== "all" || filters.status !== "all";

  return (
    <div className="space-y-6">
      <div className="pb-5">
        <div className="relative">
          <label htmlFor="catalog-search" className="sr-only">
            Search catalog objects
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            id="catalog-search"
            type="search"
            value={filters.q}
            onChange={(event) => update({ q: event.target.value })}
            placeholder="Search 25 objects — try “Saturn”, “nebula” or “Orion”"
            autoComplete="off"
            data-testid="catalog-search"
            className="field-input pl-10 pr-11 [&::-webkit-search-cancel-button]:appearance-none"
          />
          {filters.q && (
            <button
              type="button"
              onClick={() => update({ q: "" })}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:bg-white/[0.06] hover:text-ink focus-visible:outline-2 focus-visible:outline-cyan"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="mt-4">
          <h2 className="font-sans text-xs font-medium text-muted" id="catalog-category-label">
            Categories
          </h2>
          <div
            role="group"
            aria-labelledby="catalog-category-label"
            className="no-scrollbar -mx-4 mt-2.5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
          >
            <CategoryChipButton
              active={filters.category === "all"}
              label="All"
              count={categoryCounts.all}
              onClick={() => update({ category: "all" })}
            />
            {OBJECT_CATEGORIES.map((category) => (
              <CategoryChipButton
                key={category}
                category={category}
                active={filters.category === category}
                label={CATEGORY_META[category].plural}
                count={categoryCounts[category]}
                onClick={() => update({ category: category as CategoryFilter })}
              />
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Filter by status"
            className="grid grid-cols-4 gap-1 rounded-lg bg-abyss p-1 sm:inline-flex"
          >
            {STATUS_TABS.map((tab) => {
              const active = filters.status === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  data-testid={`status-filter-${tab.value}`}
                  onClick={() => update({ status: tab.value })}
                  className={cn(
                    "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-cyan sm:min-h-10 sm:px-3.5",
                    active ? "bg-surface-2 text-ink" : "text-muted hover:text-ink",
                  )}
                >
                  {tab.label}
                  <span className="font-mono text-[11px] text-muted">{statusCounts[tab.value]}</span>
                </button>
              );
            })}
          </div>
          <p className="text-sm text-muted" aria-live="polite" data-testid="catalog-results-count">
            Showing <span className="font-medium text-ink">{cards.length}</span> of {objects.length} objects
          </p>
        </div>
      </div>

      {cards.length === 0 ? (
        <EmptyState
          icon={LibraryBig}
          title="No objects match these filters"
          description={
            filters.q.trim()
              ? `Nothing matched “${filters.q.trim()}” with the current filters. Try a shorter search or clear the filters.`
              : "No objects are in this state yet. Clear the filters to see the whole catalog."
          }
          action={
            <Button
              variant="secondary"
              onClick={() => setFilters(EMPTY_CATALOG_FILTERS)}
              data-testid="catalog-clear-filters"
            >
              <RotateCcw className="size-4" aria-hidden="true" /> Clear filters
            </Button>
          }
        />
      ) : (
        <ul className="grid list-none gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" data-testid="catalog-grid">
          {cards.map(({ object, status }, index) => (
            <li key={object.id} className="flex">
              <ObjectCard
                object={object}
                status={status}
                credit={credits[object.id]}
                bestScore={bestScores[object.id] ?? null}
                userLevel={level}
                userXp={totalXp}
                priority={index < 4}
                className="w-full"
              />
            </li>
          ))}
        </ul>
      )}

      {hasActiveFilters && cards.length > 0 && (
        <div className="flex justify-center">
          <Button variant="ghost" size="sm" onClick={() => setFilters(EMPTY_CATALOG_FILTERS)}>
            <RotateCcw className="size-3.5" aria-hidden="true" /> Reset filters
          </Button>
        </div>
      )}
    </div>
  );
}

function CategoryChipButton({
  category,
  label,
  count,
  active,
  onClick,
}: {
  category?: (typeof OBJECT_CATEGORIES)[number];
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      data-testid={category ? `category-chip-${category}` : "category-chip-all"}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan sm:min-h-10",
        active ? "bg-cyan/10 text-ink" : "bg-void/40 text-ink-2 hover:bg-white/[0.04] hover:text-ink",
      )}
    >
      {category && <CategoryIcon category={category} className="size-3.5" />}
      <span>{label}</span>
      <span className="font-mono text-[11px] text-muted">{count}</span>
    </button>
  );
}
