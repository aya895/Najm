import { describe, expect, it } from "vitest";
import { mapSupabaseAuthError, mapSupabaseError } from "@/lib/backend/supabase-errors";
import { BackendError } from "@/lib/backend/types";

describe("Supabase error mapping", () => {
  it("maps auth rate limiting to a friendly retry message", () => {
    const error = mapSupabaseAuthError(new Error("email rate limit exceeded"), "signUp");
    expect(error).toBeInstanceOf(BackendError);
    expect(error.code).toBe("PROVIDER_ERROR");
    expect(error.message).toMatch(/wait a few minutes/i);
  });

  it("maps unconfirmed e-mail sign-in attempts to a clear instruction", () => {
    const error = mapSupabaseAuthError({ message: "Email not confirmed", status: 400 }, "signIn");
    expect(error.code).toBe("INVALID_CREDENTIALS");
    expect(error.message).toMatch(/confirm your e-mail/i);
  });

  it("maps invalid credentials without leaking provider details", () => {
    const error = mapSupabaseAuthError({ message: "Invalid login credentials", status: 400 }, "signIn");
    expect(error.code).toBe("INVALID_CREDENTIALS");
    expect(error.message).toBe("Incorrect e-mail or password.");
  });

  it("maps database errors during sign-up to a non-technical message", () => {
    const error = mapSupabaseAuthError(new Error("Database error saving new user"), "signUp");
    expect(error.code).toBe("PROVIDER_ERROR");
    expect(error.message).toMatch(/could not create your account/i);
  });

  it("maps duplicate sign-up errors to EMAIL_TAKEN", () => {
    const error = mapSupabaseAuthError({ message: "User already registered" }, "signUp");
    expect(error.code).toBe("EMAIL_TAKEN");
  });

  it("maps RPC level gates and preserves the required level", () => {
    const error = mapSupabaseError(new Error("LEVEL_LOCKED: This object unlocks at Level 4."));
    expect(error.code).toBe("LEVEL_LOCKED");
    expect(error.details).toEqual({ requiredLevel: 4 });
  });

  it("maps HTML/non-JSON auth responses to a clear configuration error", () => {
    const error = mapSupabaseAuthError(
      new SyntaxError('Unexpected token \'<\', "<!doctype "... is not valid JSON'),
      "signIn",
    );
    expect(error.code).toBe("PROVIDER_ERROR");
    expect(error.message).toMatch(/HTML response instead of JSON/i);
    expect(error.message).not.toMatch(/<!doctype/i);
  });

  it("maps missing PostgREST schema cache errors to an actionable message", () => {
    const tableErr = mapSupabaseError({
      code: "PGRST205",
      message: "Could not find the table 'public.catalog_objects' in the schema cache",
    });
    expect(tableErr.code).toBe("PROVIDER_ERROR");
    expect(tableErr.message).toMatch(/supabase\/migrations/i);

    const rpcErr = mapSupabaseError({
      code: "PGRST202",
      message: "Could not find the function public.get_my_progress without parameters in the schema cache",
    });
    expect(rpcErr.code).toBe("PROVIDER_ERROR");
    expect(rpcErr.message).toMatch(/supabase\/migrations/i);
  });

  it("maps network fetch failures to a friendly connectivity message", () => {
    const error = mapSupabaseAuthError(new Error("fetch failed"), "signIn");
    expect(error.code).toBe("PROVIDER_ERROR");
    expect(error.message).toMatch(/could not reach/i);
  });
});
