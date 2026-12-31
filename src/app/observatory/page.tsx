import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, Bookmark, Heart, Lock, Orbit, Settings, Star, Trophy } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { StatTile } from "@/components/data/stat-tile";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { Reveal } from "@/components/fx/reveal";
import { BadgeCard } from "@/components/gamification/badge-card";
import { LevelBadge } from "@/components/gamification/level-badge";
import { XpBar } from "@/components/gamification/xp-bar";
import { Button } from "@/components/ui/button";
import { CATALOG_OBJECTS, CATALOG_OBJECTS_BY_ID } from "@/content/server";
import { CategoryChip, CategoryIcon } from "@/features/catalog/components/category-chip";
import { ObjectArt } from "@/features/catalog/components/object-art";
import { toPublicObject } from "@/features/catalog/public";
import { LocationPill } from "@/features/location/location-pill";
import { CosmicBirthdayPanel } from "@/features/observatory/components/cosmic-birthday-panel";
import { EnvironmentPanel } from "@/features/observatory/components/environment-panel";
import { ProfileAvatarDialog } from "@/features/observatory/components/profile-avatar-dialog";
import { SavedEventsPanel } from "@/features/observatory/components/saved-events-panel";
import { localParts } from "@/lib/astronomy/time";
import { BADGES } from "@/lib/gamification/badges";
import { availableCount, positionsUnlockedAtLevel } from "@/lib/gamification/levels";
import { getBackend } from "@/lib/backend/server";
import { getViewer } from "@/lib/backend/viewer";
import type { SavedEventRecord } from "@/lib/backend/types";

export const metadata: Metadata = {
  title: "Observatory",
  description:
    "Your Najm observatory: level and XP progress, badges, saved celestial events, favorite objects, observing conditions, Cosmic Birthday and settings.",
};

function greetingFor(hour: number): string {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 18) return "Good afternoon";
  if (hour >= 18 && hour < 23) return "Good evening";
  return "Still up";
}

export default async function ObservatoryPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/observatory");
  const { user, profile, progress, levelProgress } = viewer;

  const backend = await getBackend();
  const savedEvents: SavedEventRecord[] = await backend.getSavedEvents().catch(() => []);

  const unlocked = progress.progress.filter((item) => item.unlockedAt != null);
  const explored = progress.progress.filter((item) => item.exploredAt != null);
  const unlockedCount = unlocked.length;
  const level = levelProgress.level;
  const availableNow = availableCount(level, CATALOG_OBJECTS.length);
  const earnedBadges = new Set(progress.badgeCodes);

  const favoriteObjects = progress.favoriteIds
    .map((id) =>
      Object.prototype.hasOwnProperty.call(CATALOG_OBJECTS_BY_ID, id)
        ? toPublicObject(CATALOG_OBJECTS_BY_ID[id])
        : null,
    )
    .filter((item): item is NonNullable<typeof item> => item != null);

  // Next tier preview: the two objects that become available at the next level.
  const nextLevel = level + 1;
  const nextPair = CATALOG_OBJECTS.filter((object) => object.requiredLevel === nextLevel).slice(0, 2);
  const nextLevelPositions = positionsUnlockedAtLevel(nextLevel);
  const nextPairObjects =
    nextPair.length > 0
      ? nextPair
      : nextLevelPositions
        ? CATALOG_OBJECTS.slice(nextLevelPositions[0] - 1, nextLevelPositions[1])
        : [];

  const localNow = profile.timezone ? localParts(new Date(), profile.timezone) : null;
  const greeting = greetingFor(localNow?.hour ?? new Date().getHours());
  const displayName = profile.displayName?.trim();
  const initial = (displayName?.[0] ?? user.email?.[0] ?? "?").toUpperCase();
  const greetingLabel = greeting;

  return (
    <div className="flex-1 pb-20" data-testid="observatory-page">
      <section className="star-header-field relative">
        <div className="mx-auto max-w-[1280px] px-4 pb-8 pt-8 sm:px-6 sm:pt-10 lg:px-8 lg:pb-10 lg:pt-12">
          <Reveal mode="mount" y={12}>
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex min-w-0 items-start gap-4">
                <ProfileAvatarDialog avatarUrl={profile.avatarUrl} initial={initial} />
                <div className="min-w-0">
                  <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl lg:text-5xl">
                    {greetingLabel}, <span className="text-cyan">{displayName || "stargazer"}</span>.
                  </h1>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <LocationPill variant="hud" dialogTab="search" />
                    <span className="font-mono text-xs text-muted">
                      {localNow ? `${localNow.fullLabel} local time` : "Local time appears once you set a location"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href="/observatory/settings" data-testid="observatory-settings-link">
                    <Settings className="size-4" aria-hidden="true" /> Edit Profile
                  </Link>
                </Button>
                <SignOutButton />
              </div>
            </div>
          </Reveal>

          <Reveal mode="mount" delay={0.08} className="mt-7 grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <div className="surface-card surface-card-interactive cream-edge rounded-xl p-5 sm:p-6" data-testid="progress-hero">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <LevelBadge level={level} size="lg" />
                <div className="min-w-0 flex-1">
                  <span className="sr-only">Level {level}</span>
                  <h2
                    className="mt-1 font-display text-2xl font-medium text-ink sm:text-[28px]"
                    data-testid="level-title"
                  >
                    {levelProgress.title}
                  </h2>
                  <XpBar progress={levelProgress} className="mt-3" />
                </div>
              </div>
              <div className="mt-5 grid gap-3 pt-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-muted">Total XP</p>
                  <p className="mt-1 font-sans text-xl font-semibold tabular-nums text-ink" data-testid="total-xp">
                    {progress.totalXp.toLocaleString("en-GB")} XP
                  </p>
                  <p className="mt-0.5 text-xs text-muted">+100 XP for each object&apos;s first pass</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted">
                    {levelProgress.isMaxCatalogLevel ? "Collection status" : `Next unlock · Level ${nextLevel}`}
                  </p>
                  {nextPairObjects.length > 0 ? (
                    <ul className="mt-1.5 flex flex-wrap gap-1.5" data-testid="next-unlock-preview">
                      {nextPairObjects.map((object) => (
                        <li key={object.id}>
                          <Link
                            href={`/catalog/${object.id}`}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-void/50 px-3 text-[13px] font-medium text-ink-2 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-cyan"
                          >
                            <Lock className="size-3 text-muted" aria-hidden="true" /> {object.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-sm leading-6 text-ink-2">
                      Every catalog object is available. Complete your collection by passing the remaining challenges.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3" data-testid="stat-tiles">
              <StatTile
                icon={Trophy}
                label="Unlocked"
                value={`${unlockedCount}/${CATALOG_OBJECTS.length}`}
                hint={`${explored.length} explored`}
              />
              <StatTile
                icon={Orbit}
                label="Available now"
                value={`${availableNow}/${CATALOG_OBJECTS.length}`}
                hint="Level-gate open"
                tone="accent"
              />
              <StatTile
                icon={Star}
                label="Badges"
                value={`${earnedBadges.size}/${BADGES.length}`}
                hint="Earned so far"
              />
              <StatTile icon={Bookmark} label="Saved events" value={`${savedEvents.length}`} hint="In your planner" />
            </div>
          </Reveal>
        </div>
      </section>

      <div className="mx-auto max-w-[1280px] space-y-8 px-4 pt-8 sm:px-6 lg:px-8">
        <Reveal delay={0.1} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-start">
          <div className="min-w-0 space-y-6">
            <SavedEventsPanel records={savedEvents} />

            <section
              className="surface-card surface-card-interactive cream-edge rounded-2xl p-5"
              aria-labelledby="favorites-heading"
              data-testid="favorites-panel"
            >
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2
                    id="favorites-heading"
                    className="mt-1 flex items-center gap-2 font-display text-xl font-semibold text-ink"
                  >
                    <Heart className="size-5 text-cream" aria-hidden="true" /> Favorite objects
                  </h2>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/catalog">Find more</Link>
                </Button>
              </div>
              {favoriteObjects.length === 0 ? (
                <EmptyState
                  compact
                  className="mt-4"
                  icon={Heart}
                  title="No favorites yet"
                  description="Tap “Add to favorites” on any catalog object page and it will be waiting here."
                  action={
                    <Button asChild variant="secondary" size="sm">
                      <Link href="/catalog">Open the catalog</Link>
                    </Button>
                  }
                />
              ) : (
                <ul className="mt-4" data-testid="favorites-list">
                  {favoriteObjects.map((object) => {
                    const record = progress.progress.find((item) => item.objectId === object.id);
                    const unlocked = record?.unlockedAt != null;
                    return (
                      <li key={object.id}>
                        <Link
                          href={`/catalog/${object.id}`}
                          data-testid="favorite-item"
                          data-object-id={object.id}
                          className="group flex items-center gap-3 py-3 transition-colors hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan"
                        >
                          <span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-deep">
                            <ObjectArt src={object.image.src} alt="" sizes="56px" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5">
                              <CategoryIcon category={object.category} className="size-3.5 shrink-0" />
                              <span className="truncate font-sans text-[15px] font-semibold text-ink group-hover:text-cyan">
                                {object.name}
                              </span>
                            </span>
                            <span className="mt-1 flex flex-wrap items-center gap-2">
                              <CategoryChip category={object.category} size="sm" />
                              {unlocked ? (
                                <span className="text-xs font-medium text-success">Unlocked</span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
                                  <Lock className="size-3" aria-hidden="true" /> Level {object.requiredLevel}
                                </span>
                              )}
                            </span>
                          </span>
                          <ArrowUpRight
                            className="size-4 shrink-0 text-muted transition-colors group-hover:text-cyan"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <EnvironmentPanel />
          </div>

          <div className="min-w-0 space-y-6">
            <section className="surface-card cream-edge rounded-2xl p-5" aria-labelledby="badges-heading">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <h2 id="badges-heading" className="font-display text-xl font-semibold tracking-[-0.02em] text-ink">
                  Badges
                </h2>
                <p className="text-sm text-muted" data-testid="badges-summary">
                  {earnedBadges.size} of {BADGES.length} earned
                </p>
              </div>
              <ul className="mt-4 grid list-none gap-3" aria-labelledby="badges-heading">
                {BADGES.map((badge) => (
                  <BadgeCard key={badge.code} badge={badge} earned={earnedBadges.has(badge.code)} />
                ))}
              </ul>
            </section>
            <CosmicBirthdayPanel birthDate={profile.birthDate} />
          </div>
        </Reveal>

      </div>
    </div>
  );
}
