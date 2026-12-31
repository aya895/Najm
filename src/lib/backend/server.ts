import "server-only";
import { cookies } from "next/headers";
import { resolveBackendKind } from "./config";
import { LocalBackend } from "./local-core";
import { getLocalDb } from "./local-server";
import type { SkyBackend } from "./types";

export const SESSION_COOKIE = "sky_session";
export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

/**
 * Request-scoped backend for Server Components, Server Actions and Route Handlers.
 * Selects Supabase when configured (or forced), otherwise the built-in local SQLite backend.
 */
export async function getBackend(): Promise<SkyBackend> {
  if (resolveBackendKind() === "supabase") {
    const { SupabaseBackend } = await import("./supabase-server");
    return new SupabaseBackend();
  }
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value ?? null;
  const db = await getLocalDb();
  return new LocalBackend({
    db,
    token,
    onSessionToken: async (nextToken) => {
      // Only Server Actions / Route Handlers may set cookies; those are the only callers of
      // signIn / signUp / signOut, so this is safe there.
      const store = await cookies();
      if (nextToken) {
        store.set(SESSION_COOKIE, nextToken, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: SESSION_MAX_AGE_SECONDS,
        });
      } else {
        store.delete(SESSION_COOKIE);
      }
    },
  });
}

export type { SkyBackend };
