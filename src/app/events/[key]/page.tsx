import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EventDetail } from "@/features/events/components/event-detail";
import { getViewer } from "@/lib/backend/viewer";

type PageProps = { params: Promise<{ key: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { key } = await params;
  const readable = key.replace(/-/g, "");
  return {
    title: "Event details",
    description: `Local times, visibility for your location, what to expect and calendar download for ${readable}.`,
  };
}

export default async function EventDetailPage({ params }: PageProps) {
  const { key } = await params;
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(`/events/${key}`)}`);

  return (
    <EventDetail
      eventKey={key}
      initialSavedKeys={viewer?.progress.savedEventKeys ?? []}
      defaultLeadMinutes={viewer?.profile.reminderLeadMinutes ?? 60}
      signedIn={Boolean(viewer)}
    />
  );
}
