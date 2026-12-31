import type { Metadata } from "next";
import { Reveal } from "@/components/fx/reveal";
import { LevelBadge } from "@/components/gamification/level-badge";
import { XpBar } from "@/components/gamification/xp-bar";
import { getImageCredit } from "@/content/image-credits";
import { CATALOG_OBJECTS } from "@/content/server";
import { CatalogExplorer } from "@/features/catalog/components/catalog-explorer";
import { parseCatalogFilters } from "@/features/catalog/filters";
import { toPublicCatalog } from "@/features/catalog/public";
import { computeCatalogStats } from "@/features/catalog/status";
import type { CatalogImageCredit } from "@/features/catalog/types";
import { getBackend } from "@/lib/backend/server";
import { resolveViewer } from "@/lib/backend/viewer";
import { computeLevelProgress } from "@/lib/gamification/levels";

export const metadata: Metadata = {
  title: "Catalog",
  description:
    "Browse 25 curated celestial objects across eight categories. Start with three available objects and unlock two more with every level you gain.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export default async function CatalogPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const initialFilters = parseCatalogFilters({
    q: first(params.q),
    category: first(params.category),
    status: first(params.status),
  });

  const backend = await getBackend();
  const viewer = await resolveViewer(backend);
  const progress = viewer?.progress ?? null;
  const levelProgress = computeLevelProgress(progress?.totalXp ?? 0);
  const level = levelProgress.level;

  const unlockedIds = (progress?.progress ?? []).filter((item) => item.unlockedAt != null).map((item) => item.objectId);
  const bestScores: Record<string, number> = {};
  for (const item of progress?.progress ?? []) {
    if (item.unlockedAt != null && item.bestScore != null) bestScores[item.objectId] = item.bestScore;
  }

  const objects = toPublicCatalog(CATALOG_OBJECTS);
  const credits: Record<string, CatalogImageCredit> = Object.fromEntries(
    CATALOG_OBJECTS.map((object) => [object.id, getImageCredit(object.id)]),
  );
  const stats = computeCatalogStats(objects, level, unlockedIds);

  return (
    <div className="flex-1 pb-20">
      <section className="star-header-field relative">
        <div className="mx-auto max-w-[1440px] px-4 pb-8 pt-10 sm:px-6 lg:px-8 lg:pb-12 lg:pt-14">
          <Reveal mode="mount" y={12}>
            <div className="mt-3 flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <h1 className="font-display text-4xl font-semibold tracking-[-0.02em] text-ink sm:text-5xl">
                  Explore the <span className="text-cyan">catalog</span>
                </h1>
                <p className="mt-3 text-base leading-7 text-ink-2">
                  Explore 25 fascinating worlds, stars, and constellations — pass short quizzes to unlock two new
                  discoveries with every level.
                </p>
              </div>

              <div className="surface-card cream-edge rounded-2xl p-4 sm:p-5 lg:w-[400px]" data-testid="catalog-progress">
                <div className="flex items-center gap-3">
                  <LevelBadge level={levelProgress.level} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">
                      Level {levelProgress.level} · {levelProgress.title}
                    </p>
                    <p className="mt-0.5 text-xs text-muted" data-testid="catalog-stats">
                      {stats.available}/{stats.total} available · {stats.unlocked}/{stats.total} discovered
                    </p>
                  </div>
                </div>
                <XpBar progress={levelProgress} className="mt-4" showTotals={false} />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-6 lg:px-8">
        <CatalogExplorer
          objects={objects}
          credits={credits}
          level={level}
          totalXp={levelProgress.totalXp}
          unlockedIds={unlockedIds}
          bestScores={bestScores}
          initialFilters={initialFilters}
          isGuest={!viewer}
        />
      </div>
    </div>
  );
}
