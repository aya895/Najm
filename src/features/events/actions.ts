"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getBackend } from "@/lib/backend/server";
import { BackendError, type SaveEventInput } from "@/lib/backend/types";
import type { BadgeCode } from "@/lib/gamification/badges";

const eventKeySchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9][a-z0-9-]{2,160}$/i, "Invalid event key.");

const snapshotSchema = z.object({
  key: z.string().min(1).max(160),
  title: z.string().min(1).max(200),
  category: z.enum(["meteor-shower", "lunar-eclipse", "solar-eclipse", "conjunction", "opposition", "other"]),
  subtitle: z.string().max(400),
  peakUtc: z.string().min(1).max(40),
  peakIsApprox: z.boolean(),
  visibilityStatus: z.enum(["visible", "partial", "not_visible", "global"]),
  visibilityLabel: z.string().max(200),
  bestTimeLocal: z.string().max(120).nullable(),
  locationLabel: z.string().max(120),
  timezone: z.string().max(64),
  url: z.string().max(220),
});

const saveEventSchema = z.object({
  eventKey: eventKeySchema,
  snapshot: snapshotSchema,
  remindAt: z
    .string()
    .refine((value) => !Number.isNaN(new Date(value).getTime()), "Invalid reminder time.")
    .nullable(),
});

export type SaveEventActionResult =
  | { ok: true; saved: true; newBadges: BadgeCode[] }
  | { ok: false; code: string; message: string };

export type BasicActionResult = { ok: true } | { ok: false; code: string; message: string };

function failure(error: unknown, fallback: string): { ok: false; code: string; message: string } {
  if (error instanceof BackendError) {
    const message = error.code === "UNAUTHENTICATED" ? "Sign in to save events and set reminders." : error.message;
    return { ok: false, code: error.code, message };
  }
  return { ok: false, code: "PROVIDER_ERROR", message: fallback };
}

/** Save (or update) an event in the signed-in user's observatory. Awards the Night Planner badge once. */
export async function saveEventAction(input: SaveEventInput): Promise<SaveEventActionResult> {
  const parsed = saveEventSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, code: "INVALID_INPUT", message: parsed.error.issues[0]?.message ?? "Invalid event." };
  }
  if (parsed.data.snapshot.key !== parsed.data.eventKey) {
    return { ok: false, code: "INVALID_INPUT", message: "The event snapshot does not match its key." };
  }
  try {
    const backend = await getBackend();
    const result = await backend.saveEvent({
      eventKey: parsed.data.eventKey,
      snapshot: parsed.data.snapshot,
      remindAt: parsed.data.remindAt,
    });
    revalidatePath("/observatory");
    return { ok: true, saved: true, newBadges: result.newBadges };
  } catch (error) {
    return failure(error, "The event could not be saved right now. Please try again.");
  }
}

/** Remove a saved event from the signed-in user's observatory. */
export async function removeSavedEventAction(eventKey: string): Promise<BasicActionResult> {
  const parsed = eventKeySchema.safeParse(eventKey);
  if (!parsed.success) return { ok: false, code: "INVALID_INPUT", message: "Invalid event key." };
  try {
    const backend = await getBackend();
    await backend.removeSavedEvent(parsed.data);
    revalidatePath("/observatory");
    return { ok: true };
  } catch (error) {
    return failure(error, "The saved event could not be removed right now. Please try again.");
  }
}

/** Update the reminder instant for an already saved event (null clears the reminder). */
export async function updateEventReminderAction(eventKey: string, remindAt: string | null): Promise<BasicActionResult> {
  const parsedKey = eventKeySchema.safeParse(eventKey);
  if (!parsedKey.success) return { ok: false, code: "INVALID_INPUT", message: "Invalid event key." };
  if (remindAt != null && Number.isNaN(new Date(remindAt).getTime())) {
    return { ok: false, code: "INVALID_INPUT", message: "Invalid reminder time." };
  }
  try {
    const backend = await getBackend();
    await backend.updateSavedEventReminder(parsedKey.data, remindAt);
    revalidatePath("/observatory");
    return { ok: true };
  } catch (error) {
    return failure(error, "The reminder could not be updated right now. Please try again.");
  }
}
