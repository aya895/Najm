"use client";

import * as React from "react";
import { SoundProvider } from "@/components/fx/sound-provider";
import { StarBurstOverlay } from "@/components/fx/star-burst";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { LocationProvider } from "@/features/location/location-provider";
import type { AppLocation } from "@/features/location/types";

export function AppProviders({
  children,
  initialProfileLocation,
  signedIn,
}: {
  children: React.ReactNode;
  initialProfileLocation: AppLocation | null;
  signedIn: boolean;
}) {
  return (
    <SoundProvider>
      <LocationProvider initialProfileLocation={initialProfileLocation} signedIn={signedIn}>
        <TooltipProvider delayDuration={200} skipDelayDuration={300}>
          {children}
          <StarBurstOverlay />
          <Toaster />
        </TooltipProvider>
      </LocationProvider>
    </SoundProvider>
  );
}
