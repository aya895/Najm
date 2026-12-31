import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight, Info } from "lucide-react";
import { CategoryChip, CategoryIcon } from "@/features/catalog/components/category-chip";
import { FavoriteButton } from "@/features/catalog/components/favorite-button";
import { ImageCreditLine } from "@/features/catalog/components/image-credit";
import { LockedObjectView } from "@/features/catalog/components/locked-object-view";
import { ObjectArt } from "@/features/catalog/components/object-art";
import { ObjectDetailContent, type RelatedObject } from "@/features/catalog/components/object-detail-content";
import { StatusPill } from "@/features/catalog/components/object-card";
import { toPublicObject } from "@/features/catalog/public";
import { getObjectStatus, unlockedIdSet } from "@/features/catalog/status";
import { CATEGORY_META, type CatalogObject } from "@/features/catalog/types";
import { QuizFlow } from "@/features/quiz/components/quiz-flow";
import { getImageCredit } from "@/content/image-credits";
import { CATALOG_OBJECTS, CATALOG_OBJECTS_BY_ID } from "@/content/server";
import { getBackend } from "@/lib/backend/server";
import { resolveViewer } from "@/lib/backend/viewer";
import { computeLevelProgress } from "@/lib/gamification/levels";

type PageProps = { params: Promise<{ slug: string }> };

function findObject(slug: string): CatalogObject | undefined {
  return Object.prototype.hasOwnProperty.call(CATALOG_OBJECTS_BY_ID, slug)
    ? (CATALOG_OBJECTS_BY_ID[slug] as CatalogObject)
    : undefined;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const object = findObject(slug);
  if (!object) return { title: "Object not found" };
  return {
    title: `${object.name} — ${CATEGORY_META[object.category].label}`,
    description: `${object.tagline} Explore ${object.name} in the Najm catalog.`,
  };
}

export default async function CatalogObjectPage({ params }: PageProps) {
  const { slug } = await params;
  const object = findObject(slug);
  if (!object) notFound();

  const backend = await getBackend();
  const viewer = await resolveViewer(backend);
  const levelProgress = computeLevelProgress(viewer?.progress.totalXp ?? 0);
  const level = levelProgress.level;
  const proven = viewer?.progress.progress.find((item) => item.objectId === object.id) ?? null;
  const unlockedIds = (viewer?.progress.progress ?? [])
    .filter((item) => item.unlockedAt != null)
    .map((item) => item.objectId);
  const unlockedSet = unlockedIdSet(unlockedIds);
  const status = getObjectStatus(object, level, unlockedSet);
  const locked = status === "locked";
  const credit = getImageCredit(object.id);
  const publicObject = toPublicObject(object);

  // Opening an available object's page records the"explored" step required before its quiz.
  if (viewer && !locked) {
    try {
      await backend.recordObjectView(object.id);
    } catch {
      // Progress recording is best-effort here; the quiz action re-checks and reports clearly.
    }
  }

  return (
    <div className="flex-1 pb-20">
      <div className="mx-auto max-w-[1200px] px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1 text-sm text-muted">
          <Link
            href="/catalog"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1.5 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-cyan"
          >
            <ArrowLeft className="size-4" aria-hidden="true" /> Catalog
          </Link>
          <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="px-1 text-ink-2" aria-current="page">
            {object.name}
          </span>
        </nav>

        {locked ? (
          <LockedObjectView
            object={publicObject}
            credit={credit}
            levelProgress={levelProgress}
            signedIn={Boolean(viewer)}
            availableObjects={CATALOG_OBJECTS.filter((item) => item.requiredLevel <= level)
              .slice(0, 6)
              .map((item) => ({ id: item.id, name: item.name, category: item.category }))}
          />
        ) : (
          <div className="space-y-6">
            <section className="cream-edge relative overflow-hidden rounded-2xl bg-deep">
              <div className="relative aspect-[16/10] sm:aspect-[21/9]">
                <ObjectArt
                  src={object.image.src}
                  alt={object.image.alt}
                  priority
                  sizes="(min-width: 1200px) 1136px, 100vw"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-void via-void/35 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
                  <div className="flex flex-wrap items-center gap-2">
                    <CategoryChip category={object.category} />
                    <StatusPill status={status} />
                    <span className="rounded-full bg-void/90 px-2.5 py-0.5 font-mono text-[11px] leading-5 text-ink-2">
                      Unlocks at Level {object.requiredLevel}
                    </span>
                  </div>
                  <h1 className="mt-3 flex items-center gap-3 font-display text-4xl font-medium tracking-[-0.02em] text-ink sm:text-5xl">
                    <CategoryIcon category={object.category} className="size-8" />
                    {object.name}
                  </h1>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-2 sm:text-base">{object.tagline}</p>
                </div>
              </div>
            </section>
            <ImageCreditLine credit={credit} />

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
              <ObjectDetailContent
                object={publicObject}
                related={object.relatedIds
                  .map((id) =>
                    Object.prototype.hasOwnProperty.call(CATALOG_OBJECTS_BY_ID, id)
                      ? (CATALOG_OBJECTS_BY_ID[id] as CatalogObject)
                      : null,
                  )
                  .filter((item): item is CatalogObject => item != null)
                  .map<RelatedObject>((item) => ({
                    object: toPublicObject(item),
                    status: getObjectStatus(item, level, unlockedSet),
                  }))}
              />

              <aside className="space-y-4 lg:sticky lg:top-24" aria-label="Challenge and facts">
                <div className="rounded-xl bg-abyss/50 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-sans text-lg font-semibold text-ink">
                      {status === "unlocked" ? "Your Progress" : "Ready for the challenge"}
                    </h2>
                    <StatusPill status={status} />
                  </div>
                  <p className="mt-1.5 text-sm leading-6 text-ink-2">
                    {status === "unlocked"
                      ? "You passed this challenge. Retakes stay open as practice only and award no additional XP."
                      : "You have opened this object. Pass the five-question challenge (4/5 or better) to unlock it and earn +100 XP on your first pass."}
                  </p>

                  {viewer && (
                    <dl className="mt-3.5 grid grid-cols-[1fr_auto] items-end gap-3 rounded-xl bg-abyss/50 p-3.5 text-sm">
                      <div>
                        <dt className="text-xs font-medium text-muted">Best score</dt>
                        <dd
                          className="mt-0.5 font-display text-2xl font-semibold tabular-nums text-ink"
                          data-testid="best-score"
                        >
                          {proven?.bestScore != null ? `${proven.bestScore}/5` : "Not attempted"}
                        </dd>
                      </div>
                      <div className="text-right">
                        <dt className="text-xs text-muted">Attempts</dt>
                        <dd className="mt-0.5 font-mono text-sm text-ink" data-testid="attempt-count">
                          {proven?.attempts ?? 0}
                        </dd>
                      </div>
                    </dl>
                  )}

                  <div className="mt-4 space-y-2.5">
                    <QuizFlow
                      objectId={object.id}
                      objectName={object.name}
                      signedIn={Boolean(viewer)}
                      status={status}
                    />
                    <FavoriteButton
                      objectId={object.id}
                      objectName={object.name}
                      initialFavorited={viewer?.progress.favoriteIds.includes(object.id) ?? false}
                      signedIn={Boolean(viewer)}
                    />
                  </div>
                  {!viewer && (
                    <p className="mt-3 text-center text-xs leading-5 text-muted">
                      Challenges are saved to a free account — your progress stays in your observatory.
                    </p>
                  )}
                </div>

                {object.kind === "black-hole" && (
                  <div
                    className="flex items-start gap-2.5 rounded-2xl bg-abyss/60 p-4 text-xs leading-5 text-ink-2"
                    role="note"
                  >
                    <Info className="mt-0.5 size-4 shrink-0 text-cyan" aria-hidden="true" />
                    <span>Not visually observable — the marker shows the position of its host region/galaxy.</span>
                  </div>
                )}

                <div className="rounded-xl bg-abyss/50 p-5">
                  <h2 className="font-sans text-sm font-semibold text-ink">Quick facts</h2>
                  <dl className="mt-3 grid gap-2.5 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted">Category</dt>
                      <dd className="text-right text-ink-2">{CATEGORY_META[object.category].label}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted">Constellation</dt>
                      <dd className="text-right text-ink-2">{object.constellation}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted">Distance</dt>
                      <dd className="max-w-[60%] text-right text-ink-2">{object.distanceText}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted">Unlock tier</dt>
                      <dd className="text-right font-mono text-xs text-ink-2">Level {object.requiredLevel}</dd>
                    </div>
                  </dl>
                </div>
              </aside>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
