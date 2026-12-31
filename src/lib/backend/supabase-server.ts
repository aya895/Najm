import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { ObjectCategory } from "@/features/catalog/types";
import type { SavedEventSnapshot } from "@/lib/events/types";
import type { BadgeCode } from "@/lib/gamification/badges";
import {
  BackendError,
  type AuthResult,
  type AuthUser,
  type ObjectProgress,
  type Profile,
  type ProfilePatch,
  type ProgressSummary,
  type QuizAnswerInput,
  type QuizPayload,
  type QuizSubmitResult,
  type RecordViewResult,
  type SaveEventInput,
  type SaveEventResult,
  type SavedEventRecord,
  type SignInInput,
  type SignUpInput,
  type SkyBackend,
} from "./types";
import { mapSupabaseAuthError, mapSupabaseError } from "./supabase-errors";

function normalizeSupabaseUrl(raw: string | undefined): string {
  const value = raw?.trim() ?? "";
  if (!value) {
    throw new BackendError(
      "PROVIDER_ERROR",
      "Supabase is not configured (missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).",
    );
  }
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new BackendError(
      "PROVIDER_ERROR",
      "NEXT_PUBLIC_SUPABASE_URL is not a valid URL. Use your project URL (https://<project-ref>.supabase.co).",
    );
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new BackendError("PROVIDER_ERROR", "NEXT_PUBLIC_SUPABASE_URL must use http:// or https://.");
  }
  // Using a dashboard URL or a path prefix causes Supabase API calls to return HTML instead of JSON.
  if (parsed.pathname !== "/" && parsed.pathname !== "") {
    throw new BackendError(
      "PROVIDER_ERROR",
      "NEXT_PUBLIC_SUPABASE_URL should be your Supabase project origin (https://<project-ref>.supabase.co) without a path.",
    );
  }
  return parsed.origin;
}

async function createSupabaseServerClient(): Promise<SupabaseClient> {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!rawUrl?.trim() || !key) {
    throw new BackendError(
      "PROVIDER_ERROR",
      "Supabase is not configured (missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).",
    );
  }
  const url = normalizeSupabaseUrl(rawUrl);
  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component: the proxy refreshes the session cookies instead.
        }
      },
    },
  });
}

/** Service-role client for server-only tables (apod_cache). Returns null when no service key is set. */
function createSupabaseAdminClient(): SupabaseClient | null {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!rawUrl || !serviceKey) return null;
  try {
    const url = normalizeSupabaseUrl(rawUrl);
    return createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  } catch {
    return null;
  }
}

type ProfileRow = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  latitude: number | null;
  longitude: number | null;
  location_label: string | null;
  timezone: string | null;
  bortle_estimate: number | null;
  bortle_source: "user" | "dataset" | null;
  birth_date: string | null;
  reminder_lead_minutes: number;
  onboarded_at: string | null;
};

function toProfile(row: ProfileRow, email: string): Profile {
  return {
    id: row.id,
    email,
    displayName: row.display_name,
    avatarUrl: row.avatar_url ?? null,
    latitude: row.latitude,
    longitude: row.longitude,
    locationLabel: row.location_label,
    timezone: row.timezone,
    bortleEstimate: row.bortle_estimate,
    bortleSource: row.bortle_source,
    birthDate: row.birth_date,
    reminderLeadMinutes: row.reminder_lead_minutes,
    onboardedAt: row.onboarded_at,
  };
}

/**
 * Supabase backend: cookie-based auth via @supabase/ssr, RLS-protected direct reads and
 * SECURITY DEFINER RPCs for all progress/quiz/XP mutations. The rules live in SQL
 * (supabase/migrations) and are mirrored by the local SQLite backend.
 */
export class SupabaseBackend implements SkyBackend {
  readonly kind = "supabase" as const;
  private clientPromise: Promise<SupabaseClient> | null = null;

  private client(): Promise<SupabaseClient> {
    if (!this.clientPromise) this.clientPromise = createSupabaseServerClient();
    return this.clientPromise;
  }

  private async requireUser(): Promise<AuthUser> {
    const supabase = await this.client();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw new BackendError("UNAUTHENTICATED", "Please sign in to continue.");
    return { id: data.user.id, email: data.user.email ?? "" };
  }

  readonly auth: SkyBackend["auth"] = {
    signUp: async (input: SignUpInput): Promise<AuthResult> => {
      const email = (input.email ?? "").trim().toLowerCase();
      const password = input.password ?? "";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new BackendError("INVALID_INPUT", "Enter a valid e-mail address.");
      }
      if (password.length < 8) throw new BackendError("WEAK_PASSWORD", "Use a password of at least 8 characters.");
      const supabase = await this.client();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: input.displayName?.trim() || null },
          ...(input.emailRedirectTo ? { emailRedirectTo: input.emailRedirectTo } : {}),
        },
      });
      if (error) throw mapSupabaseAuthError(error, "signUp");
      if (!data.user) throw new BackendError("PROVIDER_ERROR", "Sign-up failed. Please try again.");
      if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new BackendError("EMAIL_TAKEN", "An account with this e-mail already exists.");
      }
      if (!data.session) {
        return {
          user: { id: data.user.id, email: data.user.email ?? email },
          needsEmailConfirmation: true,
        };
      }
      return { user: { id: data.user.id, email: data.user.email ?? email } };
    },

    signIn: async (input: SignInInput): Promise<AuthResult> => {
      const supabase = await this.client();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: (input.email ?? "").trim().toLowerCase(),
        password: input.password ?? "",
      });
      if (error || !data.user) throw mapSupabaseAuthError(error, "signIn");
      return { user: { id: data.user.id, email: data.user.email ?? "" } };
    },

    signOut: async (): Promise<void> => {
      const supabase = await this.client();
      await supabase.auth.signOut();
    },

    getUser: async (): Promise<AuthUser | null> => {
      const supabase = await this.client();
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) return null;
      return { id: data.user.id, email: data.user.email ?? "" };
    },
  };

  async getProfile(): Promise<Profile | null> {
    const supabase = await this.client();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return null;
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "id, display_name, avatar_url, latitude, longitude, location_label, timezone, bortle_estimate, bortle_source, birth_date, reminder_lead_minutes, onboarded_at",
      )
      .eq("id", userData.user.id)
      .maybeSingle();
    if (error) throw mapSupabaseError(error);
    if (!data) {
      // The trigger normally creates the row; self-heal once if it is missing (requires
      // profiles_insert_own policy or service-role backfill for pre-trigger accounts).
      const rawName = (userData.user.user_metadata as { display_name?: unknown } | undefined)?.display_name;
      const displayName =
        typeof rawName === "string" && rawName.trim().length > 0 ? rawName.trim().slice(0, 60) : null;
      const { data: created, error: insertError } = await supabase
        .from("profiles")
        .upsert({ id: userData.user.id, display_name: displayName }, { onConflict: "id" })
        .select(
          "id, display_name, avatar_url, latitude, longitude, location_label, timezone, bortle_estimate, bortle_source, birth_date, reminder_lead_minutes, onboarded_at",
        )
        .single();
      if (insertError) throw mapSupabaseError(insertError);
      return toProfile(created as ProfileRow, userData.user.email ?? "");
    }
    return toProfile(data as ProfileRow, userData.user.email ?? "");
  }

  async updateProfile(patch: ProfilePatch): Promise<Profile> {
    const user = await this.requireUser();
    const supabase = await this.client();
    const update: Record<string, unknown> = {};
    if (patch.displayName !== undefined)
      update.display_name = patch.displayName?.trim() ? patch.displayName.trim() : null;
    if (patch.avatarUrl !== undefined) update.avatar_url = patch.avatarUrl?.trim() ? patch.avatarUrl.trim() : null;
    if (patch.latitude !== undefined) update.latitude = patch.latitude;
    if (patch.longitude !== undefined) update.longitude = patch.longitude;
    if (patch.locationLabel !== undefined)
      update.location_label = patch.locationLabel?.trim() ? patch.locationLabel.trim() : null;
    if (patch.timezone !== undefined) update.timezone = patch.timezone;
    if (patch.bortleEstimate !== undefined) update.bortle_estimate = patch.bortleEstimate;
    if (patch.bortleSource !== undefined) update.bortle_source = patch.bortleSource;
    if (patch.birthDate !== undefined) update.birth_date = patch.birthDate;
    if (patch.reminderLeadMinutes !== undefined) update.reminder_lead_minutes = patch.reminderLeadMinutes;
    if (patch.onboarded) {
      const existing = await this.getProfile();
      update.onboarded_at = existing?.onboardedAt ?? new Date().toISOString();
    }

    if (Object.keys(update).length === 0) {
      const current = await this.getProfile();
      if (!current) throw new BackendError("NOT_FOUND", "Profile not found.");
      return current;
    }

    const { data, error } = await supabase
      .from("profiles")
      .upsert({ id: user.id, ...update }, { onConflict: "id" })
      .select(
        "id, display_name, avatar_url, latitude, longitude, location_label, timezone, bortle_estimate, bortle_source, birth_date, reminder_lead_minutes, onboarded_at",
      )
      .single();
    if (error) {
      if ((error as { code?: string }).code === "23514") {
        throw new BackendError("INVALID_INPUT", "One of the profile values is out of range.");
      }
      throw mapSupabaseError(error);
    }
    return toProfile(data as ProfileRow, user.email);
  }

  async getProgress(): Promise<ProgressSummary | null> {
    const supabase = await this.client();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return null;
    const { data, error } = await supabase.rpc("get_my_progress");
    if (error) throw mapSupabaseError(error);
    const raw = data as {
      totalXp: number;
      level: number;
      progress: {
        objectId: string;
        exploredAt: string | null;
        unlockedAt: string | null;
        bestScore: number | null;
        attempts: number;
        lastAttemptAt: string | null;
      }[];
      badgeCodes: BadgeCode[];
      favoriteIds: string[];
      savedEventKeys: string[];
    };
    const progress: ObjectProgress[] = (raw.progress ?? []).map((p) => ({
      objectId: p.objectId,
      exploredAt: p.exploredAt,
      unlockedAt: p.unlockedAt,
      bestScore: p.bestScore,
      attempts: p.attempts,
      lastAttemptAt: p.lastAttemptAt,
    }));
    return {
      totalXp: raw.totalXp ?? 0,
      level: raw.level ?? 1,
      progress,
      badgeCodes: raw.badgeCodes ?? [],
      favoriteIds: raw.favoriteIds ?? [],
      savedEventKeys: raw.savedEventKeys ?? [],
    };
  }

  async recordObjectView(objectId: string): Promise<RecordViewResult> {
    const supabase = await this.client();
    const { data, error } = await supabase.rpc("record_object_view", { p_object_id: objectId });
    if (error) throw mapSupabaseError(error);
    const raw = data as { available: boolean; requiredLevel: number; explored: boolean; unlocked: boolean };
    return {
      available: raw.available,
      requiredLevel: raw.requiredLevel,
      explored: raw.explored,
      unlocked: raw.unlocked,
    };
  }

  async getObjectQuiz(objectId: string): Promise<QuizPayload> {
    const supabase = await this.client();
    const { data, error } = await supabase.rpc("get_object_quiz", { p_object_id: objectId });
    if (error) throw mapSupabaseError(error);
    return data as QuizPayload;
  }

  async submitObjectQuiz(objectId: string, answers: QuizAnswerInput[]): Promise<QuizSubmitResult> {
    const supabase = await this.client();
    const { data, error } = await supabase.rpc("submit_object_quiz", {
      p_object_id: objectId,
      p_answers: answers.map((a) => ({ questionId: a.questionId, selectedIndex: a.selectedIndex })),
    });
    if (error) throw mapSupabaseError(error);
    return data as QuizSubmitResult;
  }

  async toggleFavorite(objectId: string): Promise<{ favorited: boolean }> {
    const user = await this.requireUser();
    const supabase = await this.client();
    const existing = await supabase
      .from("favorite_objects")
      .select("object_id")
      .eq("user_id", user.id)
      .eq("object_id", objectId)
      .maybeSingle();
    if (existing.error) throw mapSupabaseError(existing.error);
    if (existing.data) {
      const { error } = await supabase
        .from("favorite_objects")
        .delete()
        .eq("user_id", user.id)
        .eq("object_id", objectId);
      if (error) throw mapSupabaseError(error);
      return { favorited: false };
    }
    const { error } = await supabase.from("favorite_objects").insert({ user_id: user.id, object_id: objectId });
    if (error) throw mapSupabaseError(error);
    return { favorited: true };
  }

  async saveEvent(input: SaveEventInput): Promise<SaveEventResult> {
    const user = await this.requireUser();
    const supabase = await this.client();
    const before = await supabase
      .from("user_badges")
      .select("badge_code")
      .eq("user_id", user.id)
      .eq("badge_code", "night_planner")
      .maybeSingle();
    if (before.error) throw mapSupabaseError(before.error);
    const remindAt = input.remindAt ? new Date(input.remindAt).toISOString() : null;
    const { error } = await supabase.from("saved_events").upsert(
      {
        user_id: user.id,
        event_key: input.eventKey,
        event_snapshot: input.snapshot,
        remind_at: remindAt,
      },
      { onConflict: "user_id,event_key" },
    );
    if (error) throw mapSupabaseError(error);
    const newBadges: BadgeCode[] = [];
    if (!before.data) {
      // The AFTER INSERT trigger awards Night Planner synchronously.
      const after = await supabase
        .from("user_badges")
        .select("badge_code")
        .eq("user_id", user.id)
        .eq("badge_code", "night_planner")
        .maybeSingle();
      if (after.data) newBadges.push("night_planner");
    }
    return { saved: true, newBadges };
  }

  async removeSavedEvent(eventKey: string): Promise<void> {
    const user = await this.requireUser();
    const supabase = await this.client();
    const { error } = await supabase.from("saved_events").delete().eq("user_id", user.id).eq("event_key", eventKey);
    if (error) throw mapSupabaseError(error);
  }

  async updateSavedEventReminder(eventKey: string, remindAt: string | null): Promise<void> {
    const user = await this.requireUser();
    const supabase = await this.client();
    const { data, error } = await supabase
      .from("saved_events")
      .update({ remind_at: remindAt ? new Date(remindAt).toISOString() : null })
      .eq("user_id", user.id)
      .eq("event_key", eventKey)
      .select("event_key");
    if (error) throw mapSupabaseError(error);
    if (!data || data.length === 0) throw new BackendError("NOT_FOUND", "Saved event not found.");
  }

  async getSavedEvents(): Promise<SavedEventRecord[]> {
    const user = await this.requireUser();
    const supabase = await this.client();
    const { data, error } = await supabase
      .from("saved_events")
      .select("event_key, event_snapshot, remind_at, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (error) throw mapSupabaseError(error);
    return (data ?? []).map((row) => ({
      eventKey: row.event_key as string,
      snapshot: row.event_snapshot as SavedEventSnapshot,
      remindAt: (row.remind_at as string | null) ?? null,
      createdAt: row.created_at as string,
    }));
  }

  async getApodCache(date: string): Promise<unknown | null> {
    const admin = createSupabaseAdminClient();
    if (!admin) return null;
    const { data, error } = await admin.from("apod_cache").select("payload").eq("apod_date", date).maybeSingle();
    if (error || !data) return null;
    return data.payload as unknown;
  }

  async setApodCache(date: string, payload: unknown): Promise<void> {
    const admin = createSupabaseAdminClient();
    if (!admin) return;
    await admin
      .from("apod_cache")
      .upsert({ apod_date: date, payload, fetched_at: new Date().toISOString() }, { onConflict: "apod_date" });
  }
}

export type { ObjectCategory };
