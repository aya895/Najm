"use client";

import * as React from "react";
import { Crosshair, Loader2, MapPin, Search, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NOMINATIM_ATTRIBUTION, type PlaceResult } from "@/lib/geocoding";
import { useLocation } from "./location-provider";
import type { AppLocation } from "./types";

type ReverseResponse = { mode: "reverse"; result: PlaceResult | null; fallback: PlaceResult };
type SearchResponse = { mode: "search"; results: PlaceResult[]; attribution: string };

function geolocationErrorMessage(error: GeolocationPositionError): string {
  if (error.code === error.PERMISSION_DENIED) {
    return "Location permission was denied. You can still search for a city or town below.";
  }
  if (error.code === error.POSITION_UNAVAILABLE) {
    return "Your position is not available right now. Search for a city or town instead.";
  }
  if (error.code === error.TIMEOUT) {
    return "Finding your location took too long. Try again, or search for a city.";
  }
  return "Your location could not be determined. Search for a city or town instead.";
}

export function LocationDialog({
  open,
  onOpenChange,
  onLocated,
  initialTab = "search",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after a location was chosen and saved locally/profile. */
  onLocated?: (location: AppLocation) => void;
  initialTab?: "gps" | "search";
}) {
  const { location, setLocation } = useLocation();
  const [tab, setTab] = React.useState<string>(initialTab);
  const [geoState, setGeoState] = React.useState<"idle" | "locating">("idle");
  const [geoError, setGeoError] = React.useState<string | null>(null);

  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<PlaceResult[] | null>(null);
  const [searchState, setSearchState] = React.useState<"idle" | "searching" | "error">("idle");
  const [searchError, setSearchError] = React.useState<string | null>(null);
  const [searchNonce, setSearchNonce] = React.useState(0);
  const [selecting, setSelecting] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
      setGeoError(null);
      setGeoState("idle");
    }
  }, [open, initialTab]);

  // Debounced city search.
  React.useEffect(() => {
    if (tab !== "search") return;
    const q = query.trim();
    if (q.length < 2) {
      setResults(null);
      setSearchState("idle");
      setSearchError(null);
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
  }, [query, tab, searchNonce]);

  const finish = React.useCallback(
    async (next: AppLocation, successMessage: string) => {
      const result = await setLocation(next);
      onLocated?.({ ...next });
      toast.success(successMessage, {
        description:
          next.source === "gps" || next.source === "manual"
            ? result.error
              ? "Saved for this browser only. Sign in again later to sync it to your profile."
              : undefined
            : undefined,
      });
      onOpenChange(false);
    },
    [onLocated, onOpenChange, setLocation],
  );

  const locateMe = React.useCallback(() => {
    setGeoError(null);
    if (typeof window === "undefined" || typeof navigator.geolocation?.getCurrentPosition !== "function") {
      setGeoError("This browser does not support location access. Search for a city or town instead.");
      return;
    }
    setGeoState("locating");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const roundedLat = Math.round(latitude * 10000) / 10000;
        const roundedLng = Math.round(longitude * 10000) / 10000;
        let place: PlaceResult = {
          label: `Current location (${Math.abs(roundedLat).toFixed(2)}°${roundedLat >= 0 ? "N" : "S"}, ${Math.abs(roundedLng).toFixed(2)}°${roundedLng >= 0 ? "E" : "W"})`,
          name: "Current location",
          latitude: roundedLat,
          longitude: roundedLng,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
          country: null,
        };
        try {
          const res = await fetch(`/api/geocode?lat=${roundedLat}&lng=${roundedLng}`);
          if (res.ok) {
            const data = (await res.json()) as ReverseResponse;
            if (data.mode === "reverse") place = data.result ?? data.fallback;
          }
        } catch {
          // Keep the coordinate-based fallback above.
        }
        setGeoState("idle");
        await finish(
          {
            label: place.label,
            latitude: place.latitude,
            longitude: place.longitude,
            timezone: place.timezone,
            bortleEstimate: location.bortleEstimate,
            bortleSource: location.bortleSource,
            source: "gps",
          },
          "Location updated from your device",
        );
      },
      (error) => {
        setGeoState("idle");
        setGeoError(geolocationErrorMessage(error));
      },
      { enableHighAccuracy: false, timeout: 9000, maximumAge: 300000 },
    );
  }, [finish, location.bortleEstimate, location.bortleSource]);

  const choosePlace = React.useCallback(
    async (place: PlaceResult) => {
      setSelecting(`${place.latitude},${place.longitude}`);
      // The time zone changes with the place, so a previous Bortle estimate no longer applies.
      await finish(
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
      setSelecting(null);
    },
    [finish],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Set your observing location</DialogTitle>
          <DialogDescription>
            Positions, local times and event visibility are calculated for this place. Your coordinates are only sent to
            our server when you use device location or search.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-start gap-3 rounded-2xl bg-abyss/60 px-4 py-3">
          <MapPin className="mt-0.5 size-4 shrink-0 text-cyan" aria-hidden="true" />
          <div className="min-w-0 text-sm">
            <p className="text-xs font-medium text-muted">Current location</p>
            <p className="truncate font-medium text-ink" data-testid="location-dialog-current">
              {location.label}
            </p>
            <p className="font-mono text-xs text-muted">
              {Math.abs(location.latitude).toFixed(2)}°{location.latitude >= 0 ? "N" : "S"}{" "}
              {Math.abs(location.longitude).toFixed(2)}°{location.longitude >= 0 ? "E" : "W"} · {location.timezone}
            </p>
          </div>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="search">
              <Search aria-hidden="true" /> Search for a city
            </TabsTrigger>
            <TabsTrigger value="gps">
              <Crosshair aria-hidden="true" /> Use my location
            </TabsTrigger>
          </TabsList>

          <TabsContent value="search" className="mt-4">
            <label htmlFor="location-search" className="sr-only">
              Search for a city or town
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <Input
                id="location-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Start typing a city, e.g. Manchester or Kyoto"
                className="pl-10"
                autoComplete="off"
                autoFocus
                data-testid="location-search-input"
              />
            </div>
            <div className="mt-3 min-h-32" aria-live="polite">
              {searchState === "searching" && (
                <p className="flex items-center gap-2 px-1 py-3 text-sm text-muted">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Searching places…
                </p>
              )}
              {searchState === "error" && (
                <div role="alert" className="rounded-xl bg-danger/10 p-3 text-sm text-danger">
                  <p className="flex items-center gap-2 font-medium">
                    <TriangleAlert className="size-4" aria-hidden="true" /> {searchError}
                  </p>
                  <Button variant="secondary" size="sm" className="mt-2" onClick={() => setSearchNonce((n) => n + 1)}>
                    Retry
                  </Button>
                </div>
              )}
              {searchState === "idle" && results && results.length === 0 && (
                <p className="px-1 py-3 text-sm text-ink-2">
                  No places matched “{query.trim()}”. Try a nearby larger town or a different spelling.
                </p>
              )}
              {searchState === "idle" && results && results.length > 0 && (
                <ul className="grid gap-1.5" data-testid="location-search-results">
                  {results.map((place) => {
                    const key = `${place.latitude},${place.longitude}`;
                    return (
                      <li key={`${place.label}-${key}`}>
                        <button
                          type="button"
                          onClick={() => void choosePlace(place)}
                          disabled={selecting != null}
                          className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-cyan disabled:opacity-60"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium text-ink">{place.name}</span>
                            <span className="block truncate text-xs text-muted">{place.label}</span>
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-muted">{place.timezone}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {searchState === "idle" && !results && (
                <p className="px-1 py-3 text-sm text-muted">
                  Type at least two letters. Results include an IANA time zone so local times are always correct.
                </p>
              )}
            </div>
            <p className="mt-2 text-[11px] text-muted">{NOMINATIM_ATTRIBUTION}</p>
          </TabsContent>

          <TabsContent value="gps" className="mt-4">
            <div className="rounded-2xl bg-abyss/50 p-4">
              <p className="text-sm leading-6 text-ink-2">
                Allow location access and we will use your device coordinates, then look up a nearby place name. If you
                deny permission, nothing is lost — search for a city instead.
              </p>
              <Button
                onClick={locateMe}
                disabled={geoState === "locating"}
                className="mt-4 w-full sm:w-auto"
                data-testid="location-use-gps"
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
                  className="mt-3 rounded-xl bg-warning/10 p-3 text-sm text-warning"
                  data-testid="location-gps-error"
                >
                  <p className="flex items-start gap-2">
                    <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {geoError}
                  </p>
                  <Button variant="secondary" size="sm" className="mt-2" onClick={() => setTab("search")}>
                    Search for a city instead
                  </Button>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
