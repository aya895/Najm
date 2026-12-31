import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { sanitizeNextPath } from "@/features/auth/state";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { RegisterForm } from "@/features/auth/components/register-form";
import { getBackend } from "@/lib/backend/server";

export const metadata: Metadata = {
  title: "Create account",
  description:
    "Create a free Najm account to take challenges, earn XP, unlock catalog objects and plan celestial events.",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const next = sanitizeNextPath(rawNext, "/onboarding");

  const backend = await getBackend();
  const user = await backend.auth.getUser();
  if (user) redirect(next);

  return (
    <AuthShell
      title="Create your observatory"
      subtitle="Save your progress as you learn the sky. Start with three available objects and unlock two more with every level you gain."
      footer="Free to join. The Sky explorer, catalog and events calendar also work as a guest."
    >
      <RegisterForm next={next} />
    </AuthShell>
  );
}
