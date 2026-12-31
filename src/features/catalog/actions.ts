"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getBackend } from "@/lib/backend/server";
import { BackendError, type RecordViewResult } from "@/lib/backend/types";

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid object id.")
  .max(60);

export type RecordViewActionResult =
  | { ok: true; result: RecordViewResult }
  | { ok: false; code: string; message: string };

/** Record that the signed-in user opened an available object's page (required before its quiz). */
export async function recordObjectViewAction(objectId: string): Promise<RecordViewActionResult> {
  const parsed = objectIdSchema.safeParse(objectId);
  if (!parsed.success) return { ok: false, code: "INVALID_INPUT", message: "That catalog object is not valid." };
  try {
    const backend = await getBackend();
    const result = await backend.recordObjectView(parsed.data);
    return { ok: true, result };
  } catch (error) {
    if (error instanceof BackendError) return { ok: false, code: error.code, message: error.message };
    return { ok: false, code: "PROVIDER_ERROR", message: "Progress could not be saved right now. Please try again." };
  }
}

export type ToggleFavoriteActionResult =
  | { ok: true; favorited: boolean }
  | { ok: false; code: string; message: string };

/** Add or remove an object from the signed-in user's favorites. */
export async function toggleFavoriteAction(objectId: string): Promise<ToggleFavoriteActionResult> {
  const parsed = objectIdSchema.safeParse(objectId);
  if (!parsed.success) return { ok: false, code: "INVALID_INPUT", message: "That catalog object is not valid." };
  try {
    const backend = await getBackend();
    const { favorited } = await backend.toggleFavorite(parsed.data);
    revalidatePath("/observatory");
    revalidatePath("/catalog");
    revalidatePath(`/catalog/${parsed.data}`);
    return { ok: true, favorited };
  } catch (error) {
    if (error instanceof BackendError) {
      const message =
        error.code === "UNAUTHENTICATED" ? "Sign in to save favorite objects to your observatory." : error.message;
      return { ok: false, code: error.code, message };
    }
    return {
      ok: false,
      code: "PROVIDER_ERROR",
      message: "Your favorites could not be updated right now. Please try again.",
    };
  }
}
