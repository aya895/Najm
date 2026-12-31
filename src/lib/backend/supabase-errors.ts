import { BackendError, type BackendErrorCode } from "./types";

const KNOWN_CODES: BackendErrorCode[] = [
  "UNAUTHENTICATED",
  "LEVEL_LOCKED",
  "NOT_EXPLORED",
  "NOT_FOUND",
  "INVALID_INPUT",
  "EMAIL_TAKEN",
  "INVALID_CREDENTIALS",
  "WEAK_PASSWORD",
  "PROVIDER_ERROR",
];

function isNonJsonHtmlError(message: string): boolean {
  return /<!doctype|<html\b|unexpected token\s*['"]?<['"]?|is not valid json/i.test(message);
}

function isMissingSchemaError(raw: { code?: string; message?: string } | null): boolean {
  const code = (raw?.code ?? "").toUpperCase();
  const message = raw?.message ?? "";
  return (
    code === "PGRST205" ||
    code === "PGRST202" ||
    code === "42P01" ||
    code === "42883" ||
    /could not find the (table|function) .* in the schema cache/i.test(message)
  );
}

function isNetworkError(message: string): boolean {
  return /fetch failed|networkerror|enotfound|econnrefused|econnreset|etimedout|timed? out/i.test(message);
}

/** Convert an RPC/PostgREST error (`'CODE: message'`) into a typed BackendError. */
export function mapSupabaseError(error: unknown, fallback: BackendErrorCode = "PROVIDER_ERROR"): BackendError {
  if (error instanceof BackendError) return error;
  const raw = error as { message?: string; code?: string; details?: string } | null;
  const message = raw?.message ?? "The request could not be completed. Check your connection and try again.";
  const match = /^([A-Z_]+):\s*([\s\S]*)$/.exec(message);
  if (match && (KNOWN_CODES as string[]).includes(match[1])) {
    const code = match[1] as BackendErrorCode;
    const details: Record<string, unknown> = {};
    const levelMatch = /Level (\d+)/.exec(match[2]);
    if (code === "LEVEL_LOCKED" && levelMatch) details.requiredLevel = Number(levelMatch[1]);
    return new BackendError(code, match[2], details);
  }
  if (isNonJsonHtmlError(message)) {
    return new BackendError(
      "PROVIDER_ERROR",
      "The database service returned an invalid response (HTML instead of JSON). Check NEXT_PUBLIC_SUPABASE_URL and try again.",
    );
  }
  if (isMissingSchemaError(raw)) {
    return new BackendError(
      "PROVIDER_ERROR",
      "The database schema is not set up yet. Apply supabase/migrations and run npm run seed, or set SKY_BACKEND=local.",
    );
  }
  if (isNetworkError(message)) {
    return new BackendError(
      "PROVIDER_ERROR",
      "Could not reach the database service. Check your connection and try again.",
    );
  }
  if (raw?.code === "PGRST116") return new BackendError("NOT_FOUND", "Not found.");
  if (raw?.code === "23505") return new BackendError("INVALID_INPUT", "That record already exists.");
  if (raw?.code === "23503") return new BackendError("NOT_FOUND", "Related record not found.");
  return new BackendError(fallback, message);
}

function isAuthRateLimit(error: unknown): boolean {
  const raw = error as { status?: number; message?: string } | null;
  return raw?.status === 429 || /rate limit|too many/i.test(raw?.message ?? "");
}

/** Map Supabase auth errors onto friendly, non-leaky messages. */
export function mapSupabaseAuthError(error: unknown, context: "signIn" | "signUp"): BackendError {
  if (error instanceof BackendError) return error;
  const raw = error as { status?: number; code?: string; message?: string } | null;
  const rawMessage = raw?.message ?? "";
  const message = rawMessage.toLowerCase();
  const code = (raw?.code ?? "").toLowerCase();
  if (isNonJsonHtmlError(rawMessage)) {
    return new BackendError(
      "PROVIDER_ERROR",
      "The authentication service returned an unexpected HTML response instead of JSON. Check NEXT_PUBLIC_SUPABASE_URL and your Supabase project status.",
    );
  }
  if (isNetworkError(rawMessage)) {
    return new BackendError(
      "PROVIDER_ERROR",
      "Could not reach the authentication service. Check your connection and try again.",
    );
  }
  if (isAuthRateLimit(error)) {
    return new BackendError("PROVIDER_ERROR", "Too many attempts right now. Please wait a few minutes and try again.");
  }
  if (context === "signUp") {
    if (
      message.includes("already registered") ||
      message.includes("already exists") ||
      code === "user_already_exists"
    ) {
      return new BackendError("EMAIL_TAKEN", "An account with this e-mail already exists.");
    }
    if (message.includes("password") || code === "weak_password") {
      return new BackendError("WEAK_PASSWORD", "Use a password of at least 8 characters.");
    }
    if (message.includes("database error") || message.includes("unexpected_failure")) {
      return new BackendError(
        "PROVIDER_ERROR",
        "We could not create your account right now. Please try again shortly.",
      );
    }
    return mapSupabaseError(error);
  }
  if (message.includes("email not confirmed") || code === "email_not_confirmed") {
    return new BackendError(
      "INVALID_CREDENTIALS",
      "Confirm your e-mail address first — check your inbox for the confirmation link.",
    );
  }
  if (
    message.includes("invalid login") ||
    message.includes("invalid credentials") ||
    code === "invalid_credentials" ||
    raw?.status === 400
  ) {
    return new BackendError("INVALID_CREDENTIALS", "Incorrect e-mail or password.");
  }
  if (message.includes("database error") || message.includes("unexpected_failure")) {
    return new BackendError("PROVIDER_ERROR", "Sign-in is temporarily unavailable. Please try again shortly.");
  }
  return mapSupabaseError(error);
}
