"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getBackend } from "@/lib/backend/server";
import { BackendError, type ProfilePatch } from "@/lib/backend/types";

const isoDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid birth date (YYYY-MM-DD).");

const avatarUrlSchema = z
  .string()
  .trim()
  .max(650_000, "Profile picture is too large.")
  .refine(
    (value) =>
      /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value) || /^https:\/\/[^\s]+$/.test(value),
    "Upload a PNG, JPEG, WebP, or GIF image.",
  );

const profilePatchSchema = z.object({
  displayName: z.string().trim().max(60, "Display name must be 60 characters or fewer.").nullable().optional(),
  avatarUrl: avatarUrlSchema.nullable().optional(),
  birthDate: isoDate.nullable().optional(),
  reminderLeadMinutes: z
    .number()
    .int("Reminder lead time must be a whole number of minutes.")
    .min(0, "Reminder lead time cannot be negative.")
    .max(10080, "Reminder lead time can be at most one week.")
    .optional(),
  onboarded: z.boolean().optional(),
});

export type UpdateProfileInput = {
  displayName?: string | null;
  avatarUrl?: string | null;
  birthDate?: string | null;
  reminderLeadMinutes?: number;
  onboarded?: boolean;
};

export type UpdateProfileResult = { ok: true } | { ok: false; field?: string; message: string };

/**
 * Update the signed-in user's profile fields (display name, birth date, reminder lead time,
 * onboarding flag). Location changes go through `saveProfileLocation` instead.
 */
export async function updateProfileAction(input: UpdateProfileInput): Promise<UpdateProfileResult> {
  const parsed = profilePatchSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      field: String(issue?.path[0] ?? "form"),
      message: issue?.message ?? "Those details are not valid.",
    };
  }
  const patch: ProfilePatch = {};
  if (parsed.data.displayName !== undefined) patch.displayName = parsed.data.displayName;
  if (parsed.data.avatarUrl !== undefined) patch.avatarUrl = parsed.data.avatarUrl;
  if (parsed.data.birthDate !== undefined) patch.birthDate = parsed.data.birthDate;
  if (parsed.data.reminderLeadMinutes !== undefined) patch.reminderLeadMinutes = parsed.data.reminderLeadMinutes;
  if (parsed.data.onboarded !== undefined) patch.onboarded = parsed.data.onboarded;
  try {
    const backend = await getBackend();
    await backend.updateProfile(patch);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    if (error instanceof BackendError) {
      const message = error.code === "UNAUTHENTICATED" ? "Sign in again to update your profile." : error.message;
      return { ok: false, message };
    }
    return { ok: false, message: "Your profile could not be saved right now. Please try again." };
  }
}

/** Finish the 3-step onboarding: store an optional birth date and mark the profile onboarded. */
export async function completeOnboardingAction(input: { birthDate: string | null }): Promise<UpdateProfileResult> {
  const parsed = z.object({ birthDate: isoDate.nullable() }).safeParse({ birthDate: input?.birthDate ?? null });
  if (!parsed.success) {
    return { ok: false, field: "birthDate", message: parsed.error.issues[0]?.message ?? "Enter a valid birth date." };
  }
  try {
    const backend = await getBackend();
    await backend.updateProfile({
      birthDate: parsed.data.birthDate,
      onboarded: true,
    });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    if (error instanceof BackendError) {
      const message =
        error.code === "UNAUTHENTICATED" ? "Sign in again to finish setting up your observatory." : error.message;
      return { ok: false, message };
    }
    return { ok: false, message: "Your setup could not be saved right now. Please try again." };
  }
}
