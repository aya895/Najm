import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { LoginForm } from "@/features/auth/components/login-form";
import { sanitizeNextPath } from "@/features/auth/state";
import { getBackend } from "@/lib/backend/server";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Najm observatory to continue your progress, favorites and saved events.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const next = sanitizeNextPath(rawNext, "/observatory");
  const rawError = Array.isArray(params.error) ? params.error[0] : params.error;
  const notice =
    rawError === "confirmation"
      ? "That confirmation link is invalid or has expired. Try signing in, or create a new account."
      : null;

  const backend = await getBackend();
  const user = await backend.auth.getUser();
  if (user) redirect(next);

  return (
    <AuthShell
      title="Sign in to your observatory"
      subtitle="Pick up where you left off: unlocked objects, badges, favorites and saved celestial events."
    >
      <LoginForm next={next} notice={notice} />
    </AuthShell>
  );
}
