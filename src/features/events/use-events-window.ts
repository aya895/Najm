"use client";

import * as React from "react";
import type { EventsResponse } from "@/lib/events/types";

export type EventsWindowLocation = {
  label: string;
  latitude: number;
  longitude: number;
  timezone: string;
  bortleEstimate: number | null;
};

/** Build the `/api/events` URL for a window (dates as YYYY-MM-DD in UTC bounds are fine). */
export function eventsApiUrl(location: EventsWindowLocation, fromISO: string, toISO: string): string {
  const params = new URLSearchParams({
    lat: String(location.latitude),
    lng: String(location.longitude),
    tz: location.timezone,
    from: fromISO,
    to: toISO,
    label: location.label,
  });
  if (location.bortleEstimate != null) params.set("bortle", String(location.bortleEstimate));
  return `/api/events?${params.toString()}`;
}

/**
 * Fetch computed celestial events for a location and date window from `/api/events`.
 * Aborts stale requests when inputs change; exposes `retry()` for the error state.
 */
export function useEventsWindow(
  location: EventsWindowLocation | null,
  fromISO: string,
  toISO: string,
): { data: EventsResponse | null; loading: boolean; error: string | null; retry: () => void } {
  const [state, setState] = React.useState<{ data: EventsResponse | null; loading: boolean; error: string | null }>({
    data: null,
    loading: true,
    error: null,
  });
  const [nonce, setNonce] = React.useState(0);
  const body = location ? eventsApiUrl(location, fromISO, toISO) : null;

  React.useEffect(() => {
    if (!body) return;
    const controller = new AbortController();
    setState((prev) => ({ data: prev.data, loading: true, error: null }));
    (async () => {
      try {
        const res = await fetch(body, { signal: controller.signal });
        let data: (EventsResponse & { error?: string }) | null = null;
        try {
          data = (await res.json()) as EventsResponse & { error?: string };
        } catch {
          throw new Error("Celestial events could not be loaded.");
        }
        if (!res.ok || !data || !Array.isArray(data.events))
          throw new Error(data?.error ?? "Celestial events could not be loaded.");
        setState({ data, loading: false, error: null });
      } catch (error) {
        if (controller.signal.aborted) return;
        setState((prev) => ({
          data: prev.data,
          loading: false,
          error: error instanceof Error ? error.message : "Celestial events could not be loaded.",
        }));
      }
    })();
    return () => controller.abort();
  }, [body, nonce]);

  const retry = React.useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, retry };
}
