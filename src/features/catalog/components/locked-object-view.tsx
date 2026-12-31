import Link from "next/link";
import { ArrowRight, Info, Lock } from "lucide-react";
import { LevelBadge } from "@/components/gamification/level-badge";
import { XpBar } from "@/components/gamification/xp-bar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/class-names";
import { xpForLevel, type LevelProgress } from "@/lib/gamification/levels";
import type { PublicCatalogObject } from "../public";
import { CATEGORY_META, type CatalogImageCredit } from "../types";
import { CategoryChip, CategoryIcon } from "./category-chip";
import { ImageCreditLine } from "./image-credit";
import { ObjectArt } from "./object-art";

/**
 * Level-locked detail view. Deliberately contains NO quiz, history, science, observation guide
 * or source list — only the teaser, the required level, progress toward it and links to objects
 * the visitor can already explore.
 */
export function LockedObjectView({
  object,
  credit,
  levelProgress,
  availableObjects,
  signedIn,
}: {
  object: PublicCatalogObject;
  credit?: CatalogImageCredit;
  levelProgress: LevelProgress;
  availableObjects: { id: string; name: string; category: PublicCatalogObject["category"] }[];
  signedIn: boolean;
}) {
  const startXp = xpForLevel(levelProgress.level);
  const targetXp = xpForLevel(Math.max(levelProgress.level + 1, object.requiredLevel));
  const span = Math.max(1, targetXp - startXp);
  const into = Math.min(span, Math.max(0, levelProgress.totalXp - startXp));
  const remaining = Math.max(0, targetXp - (startXp + into));
  const targetProgress: LevelProgress = {
    ...levelProgress,
    nextLevelXp: targetXp,
    xpIntoLevel: into,
    xpForNextLevel: span,
    xpToNextLevel: remaining,
    progress: into / span,
    progressPercent: Math.round((into / span) * 100),
    isMaxCatalogLevel: false,
  };
  const nextHref = `/catalog/${object.id}`;

  return (
    <div className="space-y-6" data-testid="locked-object-view">
      <div className="cream-edge relative overflow-hidden rounded-2xl bg-deep">
        <div className="relative aspect-[16/9] sm:aspect-[21/9]">
          <ObjectArt
            src={object.image.src}
            alt=""
            priority
            sizes="(min-width: 1024px) 1000px, 100vw"
            className="grayscale contrast-110 opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-void via-void/70 to-void/30" aria-hidden="true" />
          <div className="absolute inset-0 flex flex-col justify-end gap-3 p-5 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-void/85 text-ink">
                <Lock className="size-6" aria-hidden="true" />
              </span>
              <CategoryChip category={object.category} />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-void/70 px-2.5 py-1 text-xs font-medium text-ink-2">
                <Lock className="size-3.5" aria-hidden="true" /> Locked · Unlocks at Level {object.requiredLevel}
              </span>
            </div>
            <h1 className="flex items-center gap-3 font-display text-4xl font-semibold tracking-[-0.03em] text-ink sm:text-5xl">
              <CategoryIcon category={object.category} className="size-8" />
              {object.name}
            </h1>
            <p className="max-w-2xl text-sm leading-6 text-ink-2 sm:text-base">{object.tagline}</p>
          </div>
        </div>
      </div>
      <ImageCreditLine credit={credit} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="surface-card rounded-2xl p-5 sm:p-6" aria-labelledby="locked-heading">
          <h2 id="locked-heading" className="mt-1.5 font-display text-2xl font-semibold text-ink">
            Reach Level {object.requiredLevel} to unlock this object
          </h2>
          <p className="mt-2.5 text-sm leading-6 text-ink-2">
            {object.name} is part of the Level {object.requiredLevel} unlock tier. Raise your level to{" "}
            {object.requiredLevel} and it joins your available catalog automatically — then read its page and pass the
            five-question challenge to add it to your collection.
          </p>

          {signedIn ? (
            <div className="mt-5 space-y-3">
              <div className="flex items-center gap-3">
                <LevelBadge level={levelProgress.level} size="md" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">
                    Level {levelProgress.level} · {levelProgress.title}
                  </p>
                  <p className="text-xs text-muted">
                    {levelProgress.totalXp.toLocaleString("en-GB")} XP total ·{" "}
                    {object.requiredLevel - levelProgress.level} level
                    {object.requiredLevel - levelProgress.level === 1 ? "" : "s"} to go
                  </p>
                </div>
              </div>
              <XpBar
                progress={targetProgress}
                showTotals={false}
                label={`Progress to Level ${object.requiredLevel}`}
                helper={`Earn ${remaining.toLocaleString("en-GB")} more XP to reach Level ${object.requiredLevel}. Each first-pass challenge awards +100 XP.`}
              />
            </div>
          ) : (
            <div className="mt-5 rounded-2xl bg-abyss/50 p-4">
              <p className="text-sm leading-6 text-ink-2">
                You are browsing as a guest. Sign in to track XP and unlock objects — new accounts start at Level 1 with
                three available objects.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button asChild size="md">
                  <Link href={`/register?next=${encodeURIComponent(nextHref)}`}>Create free account</Link>
                </Button>
                <Button asChild variant="secondary" size="md">
                  <Link href={`/login?next=${encodeURIComponent(nextHref)}`}>Sign in</Link>
                </Button>
              </div>
            </div>
          )}

          <div className="mt-5 flex items-start gap-2.5 pl-3.5 text-xs leading-5 text-muted">
            <Info className="mt-0.5 size-3.5 shrink-0 text-cyan" aria-hidden="true" />
            <span>
              How leveling works: every first pass awards +100 XP, and each level needs 200 XP. The full details,
              observation guide and challenge for {object.name} appear here once you reach Level {object.requiredLevel}.
            </span>
          </div>
        </section>

        <aside className="surface-card h-fit rounded-2xl p-5" aria-labelledby="available-now-heading">
          <h2 id="available-now-heading" className="mt-1.5 font-display text-lg font-semibold text-ink">
            Available at your level
          </h2>
          {availableObjects.length > 0 ? (
            <ul className="mt-3 grid gap-2">
              {availableObjects.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/catalog/${item.id}`}
                    className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-abyss/40 px-3.5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-white/[0.04] focus-visible:outline-2 focus-visible:outline-cyan"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <CategoryIcon category={item.category} className="size-4" />
                      <span className="min-w-0">
                        <span className="block truncate">{item.name}</span>
                        <span className="block truncate text-xs font-normal text-muted">
                          {CATEGORY_META[item.category].label}
                        </span>
                      </span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-cyan" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm leading-6 text-ink-2">
              Explore the catalog to find objects that are open to you.
            </p>
          )}
          <Button asChild variant="ghost" size="sm" className={cn("mt-3 w-full")}>
            <Link href="/catalog">
              Browse the full catalog <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </aside>
      </div>
    </div>
  );
}
