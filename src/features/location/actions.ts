"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getBackend } from "@/lib/backend/server";
import { BackendError } from "@/lib/backend/types";

const locationSchema = z.object({
  label: z.string().trim().min(1).max(120),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timezone: z.string().trim().min(1).max(64),
  bortleEstimate: z.number().int().min(1).max(9).nullable().optional(),
  bortleSource: z.enum(["user", "dataset"]).nullable().optional(),
});

export type SaveLocationResult = { ok: true; persisted: boolean } | { ok: false; error: string };

/** Persist the selected location to the signed-in user's profile (guests keep it in localStorage). */
export async function saveProfileLocation(input: unknown): Promise<SaveLocationResult> {
  const parsed = locationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "That location is not valid." };
  try {
    const backend = await getBackend();
    const user = await backend.auth.getUser();
    if (!user) return { ok: true, persisted: false };
    const bortle = parsed.data.bortleEstimate ?? null;
    await backend.updateProfile({
      locationLabel: parsed.data.label,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      timezone: parsed.data.timezone,
      bortleEstimate: bortle,
      bortleSource: bortle != null ? (parsed.data.bortleSource ?? "user") : null,
    });
    revalidatePath("/", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    if (error instanceof BackendError) return { ok: false, error: error.message };
    return { ok: false, error: "Your location could not be saved right now. It will still be used in this browser." };
  }
}
