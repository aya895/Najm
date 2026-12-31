import { OBJECT_CATEGORIES, type ObjectCategory } from "./types";

export type CategoryFilter = ObjectCategory | "all";
export type StatusFilter = "all" | "available" | "locked" | "unlocked";

export type CatalogFilters = {
  q: string;
  category: CategoryFilter;
  status: StatusFilter;
};

export const EMPTY_CATALOG_FILTERS: CatalogFilters = { q: "", category: "all", status: "all" };

const CATEGORY_SET = new Set<string>(OBJECT_CATEGORIES);
const STATUS_SET = new Set<string>(["all", "available", "locked", "unlocked"]);

/** Parse URL search params into validated catalog filters (unknown values fall back to "all"). */
export function parseCatalogFilters(input: {
  q?: string | null;
  category?: string | null;
  status?: string | null;
}): CatalogFilters {
  const q = (input.q ?? "").trim().slice(0, 80);
  const category = input.category && CATEGORY_SET.has(input.category) ? (input.category as ObjectCategory) : "all";
  const status = input.status && STATUS_SET.has(input.status) ? (input.status as StatusFilter) : "all";
  return { q, category, status };
}

/** Serialise filters to a query string (empty string when everything is at its default). */
export function buildCatalogQuery(filters: CatalogFilters): string {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.category !== "all") params.set("category", filters.category);
  if (filters.status !== "all") params.set("status", filters.status);
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** Case-insensitive search across name, tagline, constellation and category label. */
export function matchesSearch(
  object: { name: string; tagline: string; constellation: string; category: ObjectCategory },
  categoryLabel: string,
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = `${object.name} ${object.tagline} ${object.constellation} ${categoryLabel}`.toLowerCase();
  return q.split(/\s+/).every((term) => haystack.includes(term));
}

export type FilterableObject = {
  id: string;
  name: string;
  tagline: string;
  constellation: string;
  category: ObjectCategory;
  requiredLevel: number;
};

export type FilterCard<T extends FilterableObject> = {
  object: T;
  status: "available" | "locked" | "unlocked";
};

/**
 * Compute the visible cards for the explorer and the faceted counts for each chip.
 * - Each object's status comes from the level gate + passed quizzes.
 * - Chip counts are faceted: a chip's count ignores its own dimension (so you can see what
 *   switching to it would show) while still respecting the other active filters.
 */
export function selectCatalogCards<T extends FilterableObject>(
  objects: readonly T[],
  level: number,
  unlockedIds: ReadonlySet<string>,
  filters: CatalogFilters,
  categoryLabel: (category: ObjectCategory) => string,
): {
  cards: FilterCard<T>[];
  categoryCounts: Record<CategoryFilter, number>;
  statusCounts: Record<StatusFilter, number>;
} {
  const withStatus: FilterCard<T>[] = objects.map((object) => ({
    object,
    status: unlockedIds.has(object.id) ? "unlocked" : object.requiredLevel <= level ? "available" : "locked",
  }));

  const afterSearch = withStatus.filter((card) =>
    matchesSearch(card.object, categoryLabel(card.object.category), filters.q),
  );
  const afterStatus = afterSearch.filter((card) => filters.status === "all" || card.status === filters.status);
  const afterCategory = afterSearch.filter(
    (card) => filters.category === "all" || card.object.category === filters.category,
  );

  const categoryCounts = { all: afterStatus.length } as Record<CategoryFilter, number>;
  for (const category of OBJECT_CATEGORIES) {
    categoryCounts[category] = afterStatus.filter((card) => card.object.category === category).length;
  }

  const statusCounts = {
    all: afterCategory.length,
    available: afterCategory.filter((card) => card.status === "available").length,
    locked: afterCategory.filter((card) => card.status === "locked").length,
    unlocked: afterCategory.filter((card) => card.status === "unlocked").length,
  } satisfies Record<StatusFilter, number>;

  const cards = afterCategory.filter((card) => filters.status === "all" || card.status === filters.status);
  return { cards, categoryCounts, statusCounts };
}
