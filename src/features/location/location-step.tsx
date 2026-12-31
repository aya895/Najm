"use client";

import * as React from "react";
import { Check, Crosshair, Loader2, MapPin, Search, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NOMINATIM_ATTRIBUTION, type PlaceResult } from "@/lib/geocoding";
import { cn } from "@/lib/class-names";
import { useLocation } from "./location-provider";
import type { AppLocation } from "./types";

type SearchResponse = { mode: "search"; results: PlaceResult[] };

function geoErrorMessage(error: GeolocationPositionError): string {
  if (error.code === error.PERMISSION_DENIED) {
    return "Location permission was denied. No problem — search for a city or town below, or keep the default location for now.";
  }
  if (error.code === error.POSITION_UNAVAILABLE) {
    return "Your position is not available right now. Search for a city or town instead.";
  }
  if (error.code === error.TIMEOUT) {
    return "Finding your location took too long. Try again, or search for a city.";
  }
  return "Your location could not be determined. Search for a city or town instead.";
}

/**
 * Inline location picker used during onboarding. Offers device location (with a clear denied
 * fallback) and a debounced city search; the privacy note explains what is sent where.
 */
export function LocationStep({ onContinue }: { onContinue: () => void }) {
  const { location, setLocation, isSaving } = useLocation();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<PlaceResult[] | null>(null);
  const [searchState, setSearchState] = React.useState<"idle" | "searching" | "error">("idle");
  const [searchError, setSearchError] = React.useState<string | null>(null);
  const [nonce, setNonce] = React.useState(0);
  const [geoState, setGeoState] = React.useState<"idle" | "locating">("idle");
  const [geoError, setGeoError] = React.useState<string | null>(null);
  const [locatingPlace, setLocatingPlace] = React.useState<string | null>(null);

  React.useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults(null);
      setSearchState("idle");
      return;
    }
    const controller = new AbortController();
    setSearchState("searching");
    setSearchError(null);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        let data: (SearchResponse & { error?: string }) | null = null;
        try {
          data = (await res.json()) as SearchResponse & { error?: string };
        } catch {
          throw new Error("Place search failed.");
        }
        if (!res.ok || !data || data.mode !== "search") throw new Error(data?.error ?? "Place search failed.");
        setResults(data.results);
        setSearchState("idle");
      } catch (error) {
        if (controller.signal.aborted) return;
        setSearchState("error");
        setSearchError(error instanceof Error ? error.message : "Place search failed.");
      }
    }, 450);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, nonce]);

  const save = React.useCallback(
    async (next: AppLocation, message: string) => {
      const result = await setLocation(next);
      if (result.error) toast.error(result.error);
      else toast.success(message, { description: result.persisted ? "Saved to your profile." : undefined });
    },
    [setLocation],
  );

  const useDeviceLocation = React.useCallback(() => {
    setGeoError(null);
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGeoError("This browser does not support location access. Search for a city or town below instead.");
      return;
    }
    setGeoState("locating");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const latitude = Math.round(position.coords.latitude * 10000) / 10000;
        const longitude = Math.round(position.coords.longitude * 10000) / 10000;
        const ns = latitude >= 0 ? "N" : "S";
        const ew = longitude >= 0 ? "E" : "W";
        let place: PlaceResult = {
          label: `Current location (${Math.abs(latitude).toFixed(2)}°${ns}, ${Math.abs(longitude).toFixed(2)}°${ew})`,
          name: "Current location",
          latitude,
          longitude,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
          country: null,
        };
        try {
          const res = await fetch(`/api/geocode?lat=${latitude}&lng=${longitude}`);
          if (res.ok) {
            const data = (await res.json()) as { mode: "reverse"; result: PlaceResult | null; fallback: PlaceResult };
            if (data.mode === "reverse" && data.result) place = data.result;
          }
        } catch {
          // Keep the coordinate-based label above; time zone still comes from the device when useful.
        }
        setGeoState("idle");
        await save(
          {
            label: place.label,
            latitude: place.latitude,
            longitude: place.longitude,
            timezone: place.timezone || "UTC",
            bortleEstimate: location.bortleEstimate,
            bortleSource: location.bortleSource,
            source: "gps",
          },
          "Location updated from your device",
        );
      },
      (error) => {
        setGeoState("idle");
        setGeoError(geoErrorMessage(error));
      },
      { enableHighAccuracy: false, timeout: 9000, maximumAge: 300000 },
    );
  }, [location.bortleEstimate, location.bortleSource, save]);

  const choosePlace = React.useCallback(
    async (place: PlaceResult) => {
      setLocatingPlace(`${place.latitude},${place.longitude}`);
      await save(
        {
          label: place.label,
          latitude: place.latitude,
          longitude: place.longitude,
          timezone: place.timezone,
          bortleEstimate: null,
          bortleSource: null,
          source: "manual",
        },
        `Location set to ${place.name}`,
      );
      setLocatingPlace(null);
    },
    [save],
  );

  return (
    <div className="space-y-5" data-testid="onboarding-location-step">
      <div className="rounded-2xl bg-abyss/60 p-4">
        <div className="flex items-start gap-3">
          <MapPin className="mt-0.5 size-4 shrink-0 text-cyan" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted">Current location</p>
            <p className="truncate font-medium text-ink" data-testid="onboarding-current-location">
              {location.label}
            </p>
            <p className="font-mono text-xs text-muted">
              {Math.abs(location.latitude).toFixed(2)}°{location.latitude >= 0 ? "N" : "S"}{" "}
              {Math.abs(location.longitude).toFixed(2)}°{location.longitude >= 0 ? "E" : "W"} · {location.timezone}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        <Button
          variant="secondary"
          onClick={useDeviceLocation}
          disabled={geoState === "locating" || isSaving}
          data-testid="onboarding-use-gps"
          className="w-full sm:w-auto"
        >
          {geoState === "locating" ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Finding your location…
            </>
          ) : (
            <>
              <Crosshair className="size-4" aria-hidden="true" /> Use my location
            </>
          )}
        </Button>
        {geoError && (
          <div
            role="alert"
            data-testid="onboarding-gps-error"
            className="rounded-xl bg-warning/10 p-3.5 text-sm leading-6 text-warning"
          >
            <p className="flex items-start gap-2">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{geoError}</span>
            </p>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <label htmlFor="onboarding-city-search" className="text-sm font-medium text-ink">
          Or search for a city or town
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <Input
            id="onboarding-city-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. Manchester, Kyoto or Cape Town"
            autoComplete="off"
            className="pl-10"
            data-testid="onboarding-city-search"
          />
        </div>
        <div className="min-h-12" aria-live="polite">
          {searchState === "searching" && (
            <p className="flex items-center gap-2 px-1 py-2 text-sm text-muted">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Searching places…
            </p>
          )}
          {searchState === "error" && (
            <div role="alert" className="rounded-xl bg-danger/10 p-3 text-sm text-danger">
              <p className="flex items-start gap-2">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {searchError}
              </p>
              <Button variant="secondary" size="sm" className="mt-2" onClick={() => setNonce((n) => n + 1)}>
                Retry
              </Button>
            </div>
          )}
          {searchState === "idle" && results && results.length === 0 && (
            <p className="px-1 py-2 text-sm text-ink-2">
              No places matched “{query.trim()}”. Try a nearby larger town or a different spelling.
            </p>
          )}
          {searchState === "idle" && results && results.length > 0 && (
            <ul className="grid gap-1.5" data-testid="onboarding-search-results">
              {results.map((place) => {
                const key = `${place.latitude},${place.longitude}`;
                const chosen =
                  location.label === place.label &&
                  location.latitude === place.latitude &&
                  location.longitude === place.longitude;
                return (
                  <li key={`${place.label}-${key}`}>
                    <button
                      type="button"
                      onClick={() => void choosePlace(place)}
                      disabled={locatingPlace != null}
                      className={cn(
                        "flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-cyan disabled:opacity-60",
                        chosen ? "bg-cyan/[0.08]" : "bg-abyss/40 hover:bg-white/[0.04]",
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-ink">{place.name}</span>
                        <span className="block truncate text-xs text-muted">{place.label}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-muted">
                        {locatingPlace === key ? (
                          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                        ) : chosen ? (
                          <Check className="size-3.5 text-cyan" aria-hidden="true" />
                        ) : null}
                        {place.timezone}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <p className="text-[11px] leading-5 text-muted">
          {NOMINATIM_ATTRIBUTION}. Coordinates are only sent to our server when you use device location or pick a search
          result — never in the background. You can change this later in Settings.
        </p>
      </div>

      <div className="flex flex-col-reverse gap-2 pt-5 sm:flex-row sm:justify-end">
        <Button
          onClick={onContinue}
          disabled={isSaving || geoState === "locating"}
          data-testid="onboarding-location-continue"
        >
          {isSaving ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Saving…
            </>
          ) : (
            "Continue"
          )}
        </Button>
      </div>
    </div>
  );
}
