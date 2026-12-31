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
});
