/**
 * Client-safe auth helpers and action state shapes. Kept out of `actions.ts` because a
 * `"use server"` module may only export async functions.
 */

/** Only allow same-origin relative redirect targets. */
export function sanitizeNextPath(next: string | null | undefined, fallback = "/observatory"): string {
  if (!next) return fallback;
  const trimmed = next.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) return fallback;
  return trimmed;
}

export type AuthActionState =
  | { status: "idle" }
  | { status: "error"; message: string; field?: "email" | "password" | "displayName" | "form" }
  | { status: "check-email"; message: string };

export const initialAuthState: AuthActionState = { status: "idle" };
