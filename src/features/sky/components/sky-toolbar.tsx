"use client";

import * as React from "react";
import { Check, Eye, Layers, Maximize2, RotateCcw, Shapes, Tags, Waypoints } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CategoryDot } from "@/features/catalog/components/category-chip";
import { CATEGORY_META, OBJECT_CATEGORIES, type ObjectCategory } from "@/features/catalog/types";
import { cn } from "@/lib/class-names";

function ToolButton({
  active,
  onClick,
  label,
  testId,
  children,
  pressed,
}: {
  active?: boolean;
  onClick: () => void;
  label: string;
  testId: string;
  children: React.ReactNode;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      data-testid={testId}
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-cyan sm:min-h-9 sm:min-w-9",
        active ? "bg-cyan/15 text-cyan" : "text-ink-2 hover:bg-white/[0.07] hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

/**
 * Sky toolbar (top-right): Constellations toggle, Labels toggle, Categories popover with
 * per-category visibility toggles + counts, Reset view and the Visible now list button.
 */
export function SkyToolbar({
  showConstellations,
  showLabels,
  onToggleConstellations,
  onToggleLabels,
  enabledCategories,
  onToggleCategory,
  categoryCounts,
  onResetView,
  onToggleFullscreen,
  onOpenVisibleNow,
  visibleNowCount,
}: {
  showConstellations: boolean;
  showLabels: boolean;
  onToggleConstellations: () => void;
  onToggleLabels: () => void;
  enabledCategories: ReadonlySet<ObjectCategory>;
  onToggleCategory: (category: ObjectCategory) => void;
  categoryCounts: Record<ObjectCategory, number>;
  onResetView: () => void;
  onToggleFullscreen?: () => void;
  onOpenVisibleNow: () => void;
  visibleNowCount: number;
}) {
  const [categoriesOpen, setCategoriesOpen] = React.useState(false);
  const enabledCount = OBJECT_CATEGORIES.filter((category) => enabledCategories.has(category)).length;

  return (
    <div
      className="absolute right-3 top-3 z-20 flex max-w-[calc(100%-1.5rem)] flex-col items-end gap-1 rounded-2xl border border-cyan/35 bg-[#082230]/90 p-1 backdrop-blur-md sm:right-4 sm:top-4 sm:max-w-none sm:flex-row sm:flex-wrap sm:justify-end"
      role="toolbar"
      aria-label="Sky view controls"
      data-testid="sky-toolbar"
    >
      <ToolButton
        active={showConstellations}
        onClick={onToggleConstellations}
        label="Toggle constellation lines"
        testId="sky-toggle-constellations"
        pressed={showConstellations}
      >
        <Waypoints className="size-4" aria-hidden="true" />
        <span className="hidden xl:inline">Constellations</span>
      </ToolButton>
      <ToolButton
        active={showLabels}
        onClick={onToggleLabels}
        label="Toggle labels"
        testId="sky-toggle-labels"
        pressed={showLabels}
      >
        <Tags className="size-4" aria-hidden="true" />
        <span className="hidden xl:inline">Labels</span>
      </ToolButton>

      <Popover open={categoriesOpen} onOpenChange={setCategoriesOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={`Choose object categories (${enabledCount} of ${OBJECT_CATEGORIES.length} shown)`}
            title="Choose object categories"
            data-testid="sky-categories-trigger"
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-ink-2 transition-colors hover:bg-white/[0.07] hover:text-ink focus-visible:outline-2 focus-visible:outline-cyan data-[state=open]:bg-cyan/15 data-[state=open]:text-cyan sm:min-h-9 sm:min-w-9"
          >
            <Layers className="size-4" aria-hidden="true" />
            <span className="hidden xl:inline">Categories</span>
            <span className="hidden rounded-full bg-void/60 px-1.5 font-mono text-[10px] text-muted sm:inline">
              {enabledCount}
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-[min(18rem,calc(100vw-1.5rem))] p-3">
          <p className="mt-1 text-[11px] leading-4 text-muted">
            Show or hide marker layers. The idealized sky only changes what is drawn for you — nothing is hidden by
            light pollution or weather.
          </p>
          <ul className="mt-2.5 space-y-0.5">
            {OBJECT_CATEGORIES.map((category) => {
              const meta = CATEGORY_META[category];
              const enabled = enabledCategories.has(category);
              return (
                <li key={category}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => onToggleCategory(category)}
                    data-testid={`sky-category-${category}`}
                    className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2 text-left text-sm text-ink transition-colors hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-cyan"
                  >
                    <span
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded-md transition-colors",
                        enabled ? "bg-cyan/20 text-cyan" : " bg-void/50 text-transparent",
                      )}
                      aria-hidden="true"
                    >
                      <Check className="size-3.5" />
                    </span>
                    <CategoryDot category={category} />
                    <span className="min-w-0 flex-1 truncate">{meta.plural}</span>
                    <span className="font-mono text-[11px] text-muted">{categoryCounts[category] ?? 0}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 flex items-center gap-1.5 pt-2 text-[11px] text-muted">
            <Shapes className="size-3.5 text-iris" aria-hidden="true" />
            25 catalog markers · 88 constellation figures · 5,044 stars
          </p>
        </PopoverContent>
      </Popover>

      <span className="mx-0.5 my-1.5 hidden w-px bg-hairline sm:block" aria-hidden="true" />

      <ToolButton onClick={onResetView} label="Reset view (Home)" testId="sky-reset-view">
        <RotateCcw className="size-4" aria-hidden="true" />
        <span className="hidden xl:inline">Reset view</span>
      </ToolButton>
      {onToggleFullscreen && (
        <ToolButton onClick={onToggleFullscreen} label="Enter fullscreen" testId="sky-fullscreen-button">
          <Maximize2 className="size-4" aria-hidden="true" />
          <span className="hidden xl:inline">Fullscreen</span>
        </ToolButton>
      )}
      <button
        type="button"
        onClick={onOpenVisibleNow}
        data-testid="sky-visible-now"
        aria-label={`Visible now — open list of all 25 catalog objects (${visibleNowCount} above the horizon)`}
        title="Visible now"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-cyan/10 px-2.5 text-xs font-medium text-cyan transition-colors hover:bg-cyan/20 focus-visible:outline-2 focus-visible:outline-cyan sm:min-h-9"
      >
        <Eye className="size-4" aria-hidden="true" />
        <span className="hidden sm:inline">Visible now</span>
        <span className="hidden rounded-full bg-void/50 px-1.5 font-mono text-[10px] sm:inline">{visibleNowCount}</span>
      </button>
    </div>
  );
}
