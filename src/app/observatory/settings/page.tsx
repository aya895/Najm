import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Reveal } from "@/components/fx/reveal";
import { SettingsPanel } from "@/features/observatory/components/settings-panel";
import { getViewer } from "@/lib/backend/viewer";

export const metadata: Metadata = {
  title: "Edit Profile",
  description: "Manage your profile picture, display name, observing location, reminders, and sound preferences.",
};

export default async function ObservatorySettingsPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/observatory/settings");
  const { user, profile } = viewer;

  return (
    <div className="flex-1 pb-20" data-testid="settings-page">
      <section className="star-header-field relative">
        <div className="mx-auto max-w-[1100px] px-4 pb-8 pt-8 sm:px-6 lg:px-8 lg:pb-10 lg:pt-12">
          <Link
            href="/observatory"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg text-sm font-medium text-ink-2 transition-colors hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan"
          >
            <ArrowLeft className="size-4" aria-hidden="true" /> Back to profile
          </Link>
          <Reveal mode="mount" y={10}>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl lg:text-5xl">
              Edit <span className="text-cyan">Profile</span>
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-ink-2">
              Personalize your profile picture, observing location, reminders, and audio cues in one calm place.
            </p>
          </Reveal>
        </div>
      </section>

      <div className="mx-auto max-w-[1100px] px-4 pt-8 sm:px-6 lg:px-8">
        <Reveal mode="mount" delay={0.08}>
          <SettingsPanel
            email={user.email}
            initialDisplayName={profile.displayName}
            initialAvatarUrl={profile.avatarUrl}
            initialBirthDate={profile.birthDate}
            initialReminderLeadMinutes={profile.reminderLeadMinutes}
          />
        </Reveal>
      </div>
    </div>
  );
}
