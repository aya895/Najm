"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getBackend } from "@/lib/backend/server";
import { BackendError } from "@/lib/backend/types";
import { sanitizeNextPath, type AuthActionState } from "./state";

const emailSchema = z.string().trim().toLowerCase().email("Enter a valid e-mail address.").max(254);
const passwordSchema = z
  .string()
  .min(8, "Use a password of at least 8 characters.")
  .max(200, "That password is too long.");
const nameSchema = z.string().trim().max(60, "Display name must be 60 characters or fewer.").optional();

/** Best-effort public origin of the current request, used for auth confirmation redirects. */
async function requestOrigin(): Promise<string | null> {
  const headerStore = await headers();
  const host = (headerStore.get("x-forwarded-host") ?? headerStore.get("host"))?.split(",")[0]?.trim();
  if (!host) return null;
  const forwardedProto = headerStore.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);
  const proto = forwardedProto || (isLocal ? "http" : "https");
  return `${proto}://${host}`;
}

export async function signUpAction(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const emailResult = emailSchema.safeParse(String(formData.get("email") ?? ""));
  if (!emailResult.success) return { status: "error", field: "email", message: emailResult.error.issues[0].message };
  const passwordResult = passwordSchema.safeParse(String(formData.get("password") ?? ""));
  if (!passwordResult.success)
    return { status: "error", field: "password", message: passwordResult.error.issues[0].message };
  const nameResult = nameSchema.safeParse(String(formData.get("displayName") ?? ""));
  if (!nameResult.success)
    return { status: "error", field: "displayName", message: nameResult.error.issues[0].message };
  const next = sanitizeNextPath(String(formData.get("next") ?? ""), "/onboarding");
  const origin = await requestOrigin();
  const emailRedirectTo = origin ? `${origin}/auth/callback?next=${encodeURIComponent(next)}` : null;

  try {
    const backend = await getBackend();
    const result = await backend.auth.signUp({
      email: emailResult.data,
      password: passwordResult.data,
      displayName: nameResult.data || null,
      emailRedirectTo,
    });
    if (result.needsEmailConfirmation) {
      return {
        status: "check-email",
        message: `We sent a confirmation link to ${emailResult.data}. Follow it, then sign in to finish setting up your observatory.`,
      };
    }
  } catch (error) {
    if (error instanceof BackendError) {
      const field = error.code === "EMAIL_TAKEN" ? "email" : error.code === "WEAK_PASSWORD" ? "password" : "form";
      return { status: "error", field, message: error.message };
    }
    return { status: "error", field: "form", message: "Sign-up failed unexpectedly. Please try again." };
  }
  revalidatePath("/", "layout");
  redirect(next);
}

export async function signInAction(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { status: "error", field: "form", message: "Enter your e-mail and password." };
  const next = sanitizeNextPath(String(formData.get("next") ?? ""), "/observatory");
  try {
    const backend = await getBackend();
    await backend.auth.signIn({ email, password });
  } catch (error) {
    if (error instanceof BackendError) {
      return { status: "error", field: "form", message: error.message };
    }
    return { status: "error", field: "form", message: "Sign-in failed unexpectedly. Please try again." };
  }
  revalidatePath("/", "layout");
  redirect(next);
}

export async function signOutAction(): Promise<void> {
  const backend = await getBackend();
  await backend.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
