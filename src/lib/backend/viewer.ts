import "server-only";
import { computeLevelProgress, type LevelProgress } from "@/lib/gamification/levels";
import { getBackend } from "./server";
import type { AuthUser, Profile, ProgressSummary, SkyBackend } from "./types";

export type SignedInViewer = {
  user: AuthUser;
  profile: Profile;
  progress: ProgressSummary;
  levelProgress: LevelProgress;
};

function fallbackProfile(user: AuthUser): Profile {
  return {
    id: user.id,
    email: user.email,
    displayName: null,
    avatarUrl: null,
    latitude: null,
    longitude: null,
    locationLabel: null,
    timezone: null,
    bortleEstimate: null,
    bortleSource: null,
    birthDate: null,
    reminderLeadMinutes: 60,
    onboardedAt: null,
  };
}

function emptyProgress(): ProgressSummary {
  return {
    totalXp: 0,
    level: 1,
    progress: [],
    badgeCodes: [],
    favoriteIds: [],
    savedEventKeys: [],
  };
}

/**
 * Resolve the signed-in viewer's profile and progress from a backend instance.
 * Returns null only for guests; transient profile/progress fetch failures fall back to safe
 * defaults instead of treating a valid session as logged out.
 */
export async function resolveViewer(backend: SkyBackend): Promise<SignedInViewer | null> {
  const user = await backend.auth.getUser();
  if (!user) return null;
  const [profileResult, progressResult] = await Promise.allSettled([backend.getProfile(), backend.getProgress()]);
  const profile =
    profileResult.status === "fulfilled" && profileResult.value ? profileResult.value : fallbackProfile(user);
  const progress =
    progressResult.status === "fulfilled" && progressResult.value ? progressResult.value : emptyProgress();
  return {
    user,
    profile,
    progress,
    levelProgress: computeLevelProgress(progress.totalXp),
  };
}

/** Request-scoped convenience wrapper around {@link resolveViewer}. */
export async function getViewer(): Promise<SignedInViewer | null> {
  const backend = await getBackend();
  return resolveViewer(backend);
}

/** Guest fallback: level 1, zero XP, nothing unlocked. */
export function guestLevelProgress(): LevelProgress {
  return computeLevelProgress(0);
}
