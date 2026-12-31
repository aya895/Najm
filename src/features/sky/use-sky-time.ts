"use client";

import * as React from "react";
import { instantFromLocalMinutes, localParts, resolveLocalToUtc } from "@/lib/astronomy/time";

export const SKY_SLIDER_STEP_MINUTES = 5;
/** Time-lapse cadence: one 5-minute step every 450 ms at 1× (2× advances twice as far per tick). */
export const SKY_PLAY_INTERVAL_MS = 450;
export type SkyPlaybackSpeed = 1 | 2;

function roundToStep(minutes: number): number {
  const rounded = Math.round(minutes / SKY_SLIDER_STEP_MINUTES) * SKY_SLIDER_STEP_MINUTES;
  return ((rounded % 1440) + 1440) % 1440;
}

/**
 * Time state for the sky explorer: a UTC instant plus local-time editing in the location's zone.
 * All edits resolve through Luxon so DST transitions never silently shift the displayed time.
 */
export function useSkyTime(timezone: string, initialInstantIso?: string) {
  // When an ISO instant is supplied by the server page, the first client render uses the same
  // value as the server HTML so hydration never mismatches across a minute boundary.
  const [instant, setInstant] = React.useState<Date>(() =>
    initialInstantIso ? new Date(initialInstantIso) : new Date(),
  );
  const [playing, setPlaying] = React.useState(false);
  const [speed, setSpeed] = React.useState<SkyPlaybackSpeed>(1);

  React.useEffect(() => {
    if (!initialInstantIso) return;
    setInstant(new Date());
    // Only on mount: resync to the visitor's real clock after hydration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const local = React.useMemo(() => localParts(instant, timezone), [instant, timezone]);
  const sliderMinutes = roundToStep(local.hour * 60 + local.minute);

  React.useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setInstant((prev) => new Date(prev.getTime() + SKY_SLIDER_STEP_MINUTES * speed * 60_000));
    }, SKY_PLAY_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [playing, speed]);

  const setMinutesOfDay = React.useCallback(
    (minutes: number) => {
      const snapped = roundToStep(minutes);
      const parts = localParts(instant, timezone);
      const hours = Math.floor(snapped / 60);
      const mins = snapped % 60;
      setInstant(instantFromLocalMinutes(parts.dateISO, hours * 60 + mins, timezone));
    },
    [instant, timezone],
  );

  const setDate = React.useCallback(
    (dateISO: string) => {
      if (!dateISO) return;
      const parts = localParts(instant, timezone);
      try {
        setInstant(resolveLocalToUtc(dateISO, parts.timeHHMM, timezone));
      } catch {
        /* ignore malformed dates */
      }
    },
    [instant, timezone],
  );

  const shiftHours = React.useCallback((hours: number) => {
    setInstant((prev) => new Date(prev.getTime() + hours * 3_600_000));
  }, []);

  const stepMinutes = React.useCallback((minutes: number) => {
    setInstant((prev) => new Date(prev.getTime() + minutes * 60_000));
  }, []);

  const setNow = React.useCallback(() => {
    setPlaying(false);
    setInstant(new Date());
  }, []);

  const togglePlay = React.useCallback(() => setPlaying((prev) => !prev), []);
  const pause = React.useCallback(() => setPlaying(false), []);

  return {
    instant,
    local,
    sliderMinutes,
    playing,
    speed,
    setSpeed,
    setMinutesOfDay,
    setDate,
    shiftHours,
    stepMinutes,
    setNow,
    togglePlay,
    pause,
  };
}
