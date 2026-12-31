"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellRing, CalendarDays, Clock, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/data/empty-state";
import { VisibilityBadge, visibilityToneForStatus } from "@/components/data/visibility-badge";
import { Button } from "@/components/ui/button";
import type { SavedEventRecord } from "@/lib/backend/types";
import { EVENT_CATEGORY_META } from "@/lib/events/types";
import { formatLocalDateTime } from "@/lib/astronomy/time";
import { removeSavedEventAction } from "@/features/events/actions";

/**
 * Saved celestial events in the observatory. Each row shows the stored snapshot (title,
 * category, local best time, visibility) plus its reminder time, with a remove button.
 */
export function SavedEventsPanel({ records }: { records: SavedEventRecord[] }) {
  const router = useRouter();
  const [removing, setRemoving] = React.useState<string | null>(null);
  const [removed, setRemoved] = React.useState<Set<string>>(new Set());

  const remove = async (eventKey: string, title: string) => {
    setRemoving(eventKey);
    try {
      const result = await removeSavedEventAction(eventKey);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      setRemoved((prev) => new Set(prev).add(eventKey));
      toast.success(`Removed ${title} from your saved events`);
      router.refresh();
    } catch {
      toast.error("The event could not be removed right now. Please try again.");
    } finally {
      setRemoving(null);
    }
  };

  const visible = records.filter((record) => !removed.has(record.eventKey));

  return (
    <section
      className="surface-card surface-card-interactive cream-edge rounded-2xl p-5"
      aria-labelledby="saved-events-heading"
      data-testid="saved-events-panel"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="saved-events-heading"
            className="mt-1 flex items-center gap-2 font-display text-xl font-semibold text-ink"
          >
            <CalendarDays className="size-5 text-cream" aria-hidden="true" /> Saved events
          </h2>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link href="/events">Browse events</Link>
        </Button>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          compact
          className="mt-4"
          icon={CalendarDays}
          title="No saved events yet"
          description="Save an eclipse, meteor shower or conjunction from the events calendar and it will appear here with its reminder."
          action={
            <Button asChild variant="secondary" size="sm">
              <Link href="/events">Find an event to save</Link>
            </Button>
          }
        />
      ) : (
        <ul className="mt-4" data-testid="saved-events-list">
          {visible.map((record) => {
            const snap = record.snapshot;
            const meta = EVENT_CATEGORY_META[snap.category];
            const peakLabel = snap.bestTimeLocal ?? formatLocalDateTime(snap.peakUtc, snap.timezone);
            return (
              <li
                key={record.eventKey}
                className="py-3.5"
                data-testid="saved-event-item"
                data-event-key={record.eventKey}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium" style={{ color: meta.accent }}>
                        {meta.label}
                      </span>
                      <VisibilityBadge tone={visibilityToneForStatus(snap.visibilityStatus)}>
                        {snap.visibilityLabel}
                      </VisibilityBadge>
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-semibold leading-6 text-ink">
                      <Link
                        href={snap.url}
                        className="underline-offset-4 hover:text-cyan hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
                      >
                        {snap.title}
                      </Link>
                    </h3>
                    <p className="mt-1 flex items-start gap-1.5 font-mono text-[11px] leading-5 text-muted">
                      <Clock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {peakLabel}
                        {snap.peakIsApprox ? "(approximate)" : ""} · {snap.locationLabel}
                      </span>
                    </p>
                    <p
                      className="mt-1.5 flex items-start gap-1.5 text-xs leading-5 text-ink-2"
                      data-testid="saved-event-reminder"
                    >
                      <BellRing className="mt-0.5 size-3.5 shrink-0 text-cream" aria-hidden="true" />
                      {record.remindAt ? (
                        <span>Reminder set for {formatLocalDateTime(record.remindAt, snap.timezone)}</span>
                      ) : (
                        <span>No reminder set — add the event to your calendar for an alarm.</span>
                      )}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => void remove(record.eventKey, snap.title)}
                    disabled={removing === record.eventKey}
                    aria-label={`Remove ${snap.title} from saved events`}
                    data-testid="saved-event-remove"
                    className="shrink-0 text-muted hover:text-danger"
                  >
                    {removing === record.eventKey ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 className="size-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
