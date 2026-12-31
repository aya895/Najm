"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/class-names";
import type { AppLocation } from "@/features/location/types";
import { BADGE_BY_CODE } from "@/lib/gamification/badges";
import type { SkyEvent } from "@/lib/events/types";
import { removeSavedEventAction, saveEventAction } from "../actions";
import { buildEventSnapshot, reminderInstant } from "../snapshot";

/**
 * Save / unsave an event in the signed-in user's observatory. Saving stores a snapshot (so the
 * observatory lists events without recomputation), sets the reminder from the profile lead time,
 * and awards the Night Planner badge the first time.
 */
export function SaveEventButton({
  event,
  location,
  saved,
  signedIn,
  reminderLeadMinutes,
  nextPath,
  onSavedChange,
  compact = false,
  className,
}: {
  event: SkyEvent;
  location: Pick<AppLocation, "label" | "latitude" | "longitude" | "timezone" | "bortleEstimate">;
  saved: boolean;
  signedIn: boolean;
  reminderLeadMinutes: number;
  nextPath: string;
  onSavedChange?: (eventKey: string, saved: boolean) => void;
  compact?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const [optimistic, setOptimistic] = React.useState(saved);
  const [pending, setPending] = React.useState(false);

  React.useEffect(() => {
    setOptimistic(saved);
  }, [saved]);

  if (!signedIn) {
    return (
      <Button
        asChild
        variant="ghost"
        size="sm"
        className={cn("shrink-0 text-ink-2", className)}
        data-testid="save-event-signin-link"
      >
        <Link href={`/login?next=${encodeURIComponent(nextPath)}`} aria-label={`Sign in to save ${event.title}`}>
          <Bookmark className="size-4" aria-hidden="true" />
          {!compact && "Sign in to save"}
        </Link>
      </Button>
    );
  }

  const toggle = async () => {
    setPending(true);
    const wasSaved = optimistic;
    setOptimistic(!wasSaved);
    try {
      if (wasSaved) {
        const result = await removeSavedEventAction(event.key);
        if (!result.ok) {
          setOptimistic(wasSaved);
          toast.error(result.message);
          return;
        }
        onSavedChange?.(event.key, false);
        toast.success("Event removed from your observatory");
        router.refresh();
        return;
      }
      const snapshot = buildEventSnapshot(event, { label: location.label, timezone: location.timezone });
      const remindAt = reminderInstant(event, reminderLeadMinutes);
      const result = await saveEventAction({ eventKey: event.key, snapshot, remindAt });
      if (!result.ok) {
        setOptimistic(wasSaved);
        toast.error(result.message);
        return;
      }
      onSavedChange?.(event.key, true);
      const badge = result.newBadges.includes("night_planner") ? BADGE_BY_CODE.night_planner : null;
      toast.success("Event saved to your observatory", {
        description: badge
          ? `New badge earned: ${badge.name} — ${badge.description}`
          : remindAt
            ? `Reminder set for ${reminderLeadMinutes} minutes before the best viewing time.`
            : "You can add a calendar reminder from the event page.",
      });
      router.refresh();
    } catch {
      setOptimistic(wasSaved);
      toast.error("The event could not be saved right now. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <Button
      variant="ghost"
      size={compact ? "sm" : "md"}
      onClick={() => void toggle()}
      disabled={pending}
      aria-pressed={optimistic}
      aria-label={optimistic ? `Remove ${event.title} from saved events` : `Save ${event.title} to your observatory`}
      data-testid="save-event-button"
      data-saved={optimistic ? "true" : "false"}
      className={cn(
        "shrink-0",
        optimistic && "border border-cream/55 bg-cream/12 text-cream hover:bg-cream/18",
        className,
      )}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : optimistic ? (
        <BookmarkCheck className="size-4" aria-hidden="true" />
      ) : (
        <Bookmark className="size-4" aria-hidden="true" />
      )}
      {compact ? <span className="sr-only">{optimistic ? "Saved" : "Save"}</span> : optimistic ? "Saved" : "Save event"}
    </Button>
  );
}
