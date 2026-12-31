"use client";

import * as React from "react";
import { ChevronDown, Lock, MapPin } from "lucide-react";
import { cn } from "@/lib/class-names";
import { useLocation } from "./location-provider";
import { LocationDialog } from "./location-dialog";

/**
 * Compact location control. Opens the location dialog (device location or city search).
 * `variant="hud"` is the translucent style used over the sky canvas.
 */
export function LocationPill({
  variant = "plain",
  className,
  dialogTab,
  label,
  locked = false,
  lockedHint = "Sign in to change your location",
}: {
  variant?: "plain" | "hud";
  className?: string;
  dialogTab?: "gps" | "search";
  label?: string;
  /** Guests cannot change the location on restricted features such as the 3D sky. */
  locked?: boolean;
  lockedHint?: string;
}) {
  const { location, hasUserLocation } = useLocation();
  const [open, setOpen] = React.useState(false);
  const [tab, setTab] = React.useState<"gps" | "search">(dialogTab ?? "search");

  if (locked) {
    return (
      <span
        className={cn(
          "inline-flex min-h-11 max-w-full items-center gap-2 rounded-full px-3 text-left text-sm",
          variant === "hud" ? "border border-cyan/35 bg-[#08202E] text-ink backdrop-blur-md" : "text-ink-2",
          className,
        )}
        title={lockedHint}
        aria-label={`Location fixed to ${label ?? location.label}. ${lockedHint}.`}
        data-testid="location-pill"
        data-locked="true"
      >
        <Lock className="size-4 shrink-0 text-warning" aria-hidden="true" />
        <span className="truncate font-medium">{label ?? location.label}</span>
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setTab(dialogTab ?? (hasUserLocation ? "search" : "gps"));
          setOpen(true);
        }}
        className={cn(
          "group inline-flex min-h-11 max-w-full items-center gap-2 rounded-full px-3 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan",
          variant === "hud"
            ? "bg-[#08202E] text-ink backdrop-blur-md hover:bg-[#0c2c3e]"
            : "text-ink-2 hover:bg-white/[0.06] hover:text-ink",
          className,
        )}
        aria-label={`Change location. Current location: ${location.label}`}
        data-testid="location-pill"
      >
        <MapPin className={cn("size-4 shrink-0", hasUserLocation ? "text-cyan" : "text-warning")} aria-hidden="true" />
        <span className="truncate font-medium">{label ?? location.label}</span>
        <ChevronDown
          className="size-3.5 shrink-0 text-muted transition-transform group-hover:translate-y-px"
          aria-hidden="true"
        />
      </button>
      <LocationDialog open={open} onOpenChange={setOpen} initialTab={tab} />
    </>
  );
}
