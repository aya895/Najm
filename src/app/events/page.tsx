import type { Metadata } from "next";
import { Reveal } from "@/components/fx/reveal";
import { EventsExplorer } from "@/features/events/components/events-explorer";
import { getViewer } from "@/lib/backend/viewer";

export const metadata: Metadata = {
  title: "Celestial events",
  description:
    "Track upcoming eclipses, meteor showers, planetary meet-ups, and seasonal turning points in your local time.",
};

export default async function EventsPage() {
  const viewer = await getViewer();

  return (
    <div className="flex-1 pb-20">
      <section className="star-header-field relative">
        <div className="mx-auto max-w-[1280px] px-4 pb-8 pt-10 sm:px-6 lg:px-8 lg:pb-10 lg:pt-14">
          <Reveal mode="mount" y={12}>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-ink sm:text-5xl">
              Celestial <span className="text-cyan">events</span>
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-ink-2">
              Find upcoming eclipses, meteor showers, and bright planetary gatherings tailored to your local sky and
              time zone.
            </p>
          </Reveal>
        </div>
      </section>

      <div className="mx-auto max-w-[1280px] px-4 pt-8 sm:px-6 lg:px-8">
        <EventsExplorer
          initialSavedKeys={viewer?.progress.savedEventKeys ?? []}
          reminderLeadMinutes={viewer?.profile.reminderLeadMinutes ?? 60}
          signedIn={Boolean(viewer)}
        />
      </div>
    </div>
  );
}
