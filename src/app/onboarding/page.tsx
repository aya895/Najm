import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingWizard } from "@/features/onboarding/components/onboarding-wizard";
import { getViewer } from "@/lib/backend/viewer";

export const metadata: Metadata = {
  title: "Welcome",
  description:
    "Finish setting up your Najm observatory: location for accurate sky calculations and an optional Cosmic Birthday.",
};

export default async function OnboardingPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/onboarding");
  if (viewer.profile.onboardedAt) redirect("/observatory");

  return (
    <div className="nebula-field flex-1">
      <OnboardingWizard displayName={viewer.profile.displayName} initialBirthDate={viewer.profile.birthDate} />
    </div>
  );
}
