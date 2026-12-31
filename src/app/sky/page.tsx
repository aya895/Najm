import type { Metadata } from "next";
import { getImageCredit } from "@/content/image-credits";
import { CATALOG_OBJECTS } from "@/content/server";
import { toPublicCatalog } from "@/features/catalog/public";
import { SkyExplorer } from "@/features/sky/components/sky-explorer";
import { getViewer } from "@/lib/backend/viewer";

export const metadata: Metadata = {
  title: "Sky explorer",
  description:
    "Explore a calculated 3D night sky for your location and any date or hour: 5,044 stars, 88 constellation figures, the Sun, Moon, planets and 25 catalog objects. Idealized clear-sky positions, with real-world visibility explained separately.",
};

export default async function SkyPage() {
  const viewer = await getViewer();
  const objects = toPublicCatalog(CATALOG_OBJECTS);
  const credits = Object.fromEntries(CATALOG_OBJECTS.map((object) => [object.id, getImageCredit(object.id)]));
  const unlockedIds = (viewer?.progress.progress ?? [])
    .filter((item) => item.unlockedAt != null)
    .map((item) => item.objectId);

  return (
    <SkyExplorer
      objects={objects}
      credits={credits}
      signedIn={Boolean(viewer)}
      level={viewer?.levelProgress.level ?? 1}
      unlockedIds={unlockedIds}
      initialInstantIso={new Date().toISOString()}
    />
  );
}
