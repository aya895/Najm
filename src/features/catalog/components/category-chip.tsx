import { CircleDot, Compass, Globe2, Orbit, Sparkles, Star, Sun, Waypoints, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/class-names";
import { CATEGORY_META, type ObjectCategory } from "../types";

export const CATEGORY_ICONS: Record<ObjectCategory, LucideIcon> = {
  planets: Globe2,
  stars: Star,
  constellations: Waypoints,
  nebulae: Sparkles,
  galaxies: Orbit,
  "star-clusters": Compass,
  "black-holes": CircleDot,
  other: Sun,
};

/** Small category icon rendered before object names to distinguish object types at a glance. */
export function CategoryIcon({ category, className }: { category: ObjectCategory; className?: string }) {
  const Icon = CATEGORY_ICONS[category] ?? Star;
  return (
    <Icon
      className={cn("size-4 shrink-0", className)}
      style={{ color: CATEGORY_META[category].accent }}
      aria-hidden="true"
    />
  );
}

/** Small category colour dot (decorative — always paired with the category name). */
export function CategoryDot({ category, className }: { category: ObjectCategory; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-2 shrink-0 rounded-full", className)}
      style={{ backgroundColor: CATEGORY_META[category].accent }}
    />
  );
}

/**
 * Category pill with icon, accent dot, and label.
 */
export function CategoryChip({
  category,
  count,
  className,
  size = "md",
}: {
  category: ObjectCategory;
  count?: number;
  className?: string;
  size?: "sm" | "md";
}) {
  const meta = CATEGORY_META[category];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-void/90 font-medium text-ink backdrop-blur-sm",
        size === "sm" ? "px-2 py-0.5 text-[11px] leading-5" : "px-2.5 py-1 text-xs leading-5",
        className,
      )}
    >
      <CategoryIcon category={category} className={size === "sm" ? "size-3" : "size-3.5"} />
      <span>{meta.label}</span>
      {count != null && <span className="font-mono text-[11px] text-muted">{count}</span>}
    </span>
  );
}
