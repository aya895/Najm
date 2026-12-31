import type { Metadata } from "next";
import { getImageCredit } from "@/content/image-credits";
import { CATALOG_OBJECTS_BY_ID } from "@/content/server";
import { toPublicObject } from "@/features/catalog/public";
import { getObjectStatus } from "@/features/catalog/status";
import { DEFAULT_LOCATION } from "@/features/location/types";
import { LandingCta } from "@/features/landing/components/cta-band";
import { HowItWorks, IdealVsReal } from "@/features/landing/components/explainers";
import { FeaturedDiscoveries, type FeaturedObject } from "@/features/landing/components/featured-discoveries";
import { LandingHero } from "@/features/landing/components/hero";
import { UpcomingEvents } from "@/features/landing/components/upcoming-events";
import { getBackend } from "@/lib/backend/server";
import { resolveViewer } from "@/lib/backend/viewer";
import { computeEvents } from "@/lib/events/compute";
import type { SkyEvent } from "@/lib/events/types";

export const metadata: Metadata = {
  title: "Najm",
  description:
    "Explore a live 3D night sky tailored to your location, discover celestial objects, and track upcoming eclipses, meteor showers, and planetary gatherings.",
};

const FEATURED_IDS = ["moon", "jupiter", "sirius", "saturn"] as const;

function effectiveTime(event: SkyEvent): number {
  return new Date(event.visibility.bestTimeUtc ?? event.peakUtc).getTime();
}

function globalUpcomingEvents(now: number): SkyEvent[] {
  const from = new Date(now - 6 * 3_600_000);
  const to = new Date(now + 120 * 86_400_000);
  try {
    return computeEvents({
      from,
      to,
      location: DEFAULT_LOCATION,
    })
      .filter((event) => effectiveTime(event) >= now - 6 * 3_600_000)
      .sort((a, b) => effectiveTime(a) - effectiveTime(b))
      .slice(0, 3);
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const backend = await getBackend();
  const viewer = await resolveViewer(backend);
  const signedIn = Boolean(viewer);
  const level = viewer?.levelProgress.level ?? 1;
  const unlockedIds = new Set(
    (viewer?.progress.progress ?? []).filter((item) => item.unlockedAt != null).map((item) => item.objectId),
  );

  const featured: FeaturedObject[] = FEATURED_IDS.flatMap((id) => {
    const object = CATALOG_OBJECTS_BY_ID[id];
    if (!object) return [];
    return [
      {
        object: toPublicObject(object),
        status: getObjectStatus(object, level, unlockedIds),
        credit: getImageCredit(object.id),
      },
    ];
  });

  // eslint-disable-next-line react-hooks/purity
  const globalEvents = globalUpcomingEvents(Date.now());

  return (
    <div className="flex-1 pb-20 md:pb-0" data-testid="landing-page">
      <LandingHero
        user={
          viewer
            ? {
                email: viewer.user.email,
                displayName: viewer.profile.displayName,
                avatarUrl: viewer.profile.avatarUrl,
              }
            : null
        }
      />

      <div className="mx-auto max-w-[1280px] space-y-16 px-4 py-14 sm:px-6 lg:space-y-24 lg:px-8 lg:py-20">
        <UpcomingEvents globalEvents={globalEvents} signedIn={signedIn} />
        <FeaturedDiscoveries items={featured} signedIn={signedIn} />
        <HowItWorks signedIn={signedIn} />
        <IdealVsReal />
      </div>

      <LandingCta signedIn={signedIn} />
    </div>
  );
}
