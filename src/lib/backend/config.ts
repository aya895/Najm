import type { BackendKind } from "./types";

/** True when the public Supabase environment variables are present. */
export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim());
}

/**
 * Which backend the server should use.
 * - `SKY_BACKEND=local` forces the built-in SQLite backend.
 * - `SKY_BACKEND=supabase` forces Supabase (requires credentials).
 * - Unset: Supabase when credentials exist, otherwise the local backend (works out of the box).
 */
export function resolveBackendKind(): BackendKind {
  const explicit = process.env.SKY_BACKEND?.trim().toLowerCase();
  if (explicit === "local") return "local";
  if (explicit === "supabase") return "supabase";
  return isSupabaseConfigured() ? "supabase" : "local";
}
