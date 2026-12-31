"use client";

import * as React from "react";
import { CloudSun, Droplets, Eye, RefreshCw, Thermometer, Wind } from "lucide-react";
import { ErrorState } from "@/components/data/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BORTLE_OPTIONS } from "@/features/location/types";
import { useLocation } from "@/features/location/location-provider";
import { formatAltitude } from "@/lib/astronomy/coordinates";
import { cloudCoverHint } from "@/lib/environment/weather";
import type { EnvironmentSnapshot } from "@/lib/environment/service";
import { cn } from "@/lib/class-names";

export const UNAVAILABLE_BORTLE_TEXT = "Unavailable Bortle data for this location";

function metric(value: number | null | undefined, unit: string, digits = 0): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${value.toFixed(digits)}${unit}`;
}

function MoonIllustration({ illumination }: { illumination: number }) {
  const lit = Math.min(1, Math.max(0, illumination / 100));
  const offset = (1 - lit) * 54;
  return (
    <svg viewBox="0 0 112 112" className="size-24 shrink-0" aria-hidden="true">
      <defs>
        <radialGradient id="env-moon-body" cx="38%" cy="34%" r="72%">
          <stop offset="0%" stopColor="#f7f2ee" />
          <stop offset="55%" stopColor="#c9d4e8" />
          <stop offset="100%" stopColor="#7f95ba" />
        </radialGradient>
        <clipPath id="env-moon-clip">
          <circle cx="56" cy="56" r="34" />
        </clipPath>
      </defs>
      <circle cx="56" cy="56" r="42" fill="#3c498b" opacity="0.22" />
      <circle cx="56" cy="56" r="34" fill="url(#env-moon-body)" />
      <g clipPath="url(#env-moon-clip)" opacity="0.85">
        <circle cx={56 + offset} cy="52" r="34" fill="#12122b" />
      </g>
      <circle cx="45" cy="44" r="5" fill="#8ca4ca" opacity="0.3" />
      <circle cx="66" cy="65" r="7" fill="#8ca4ca" opacity="0.24" />
      <circle cx="60" cy="35" r="3" fill="#8ca4ca" opacity="0.3" />
    </svg>
  );
}

function LightPollutionIllustration() {
  return (
    <svg viewBox="0 0 112 112" className="size-24 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="env-pollution-glow" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#e8ba78" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#538dca" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#12122b" stopOpacity="0" />
        </linearGradient>
        <clipPath id="env-pollution-clip">
          <rect x="12" y="12" width="88" height="88" rx="24" />
        </clipPath>
      </defs>
      <rect x="12" y="12" width="88" height="88" rx="24" fill="#171a38" />
      <g clipPath="url(#env-pollution-clip)">
        <rect x="12" y="54" width="88" height="46" fill="url(#env-pollution-glow)" />
        <circle cx="30" cy="34" r="1.6" fill="#f7f2ee" />
        <circle cx="48" cy="24" r="1.3" fill="#8ca4ca" />
        <circle cx="68" cy="32" r="1.7" fill="#f7f2ee" />
        <circle cx="84" cy="24" r="1.2" fill="#538dca" />
        <circle cx="78" cy="47" r="1.4" fill="#f7f2ee" />
        <circle cx="24" cy="52" r="1.2" fill="#8ca4ca" />
        <path d="M12 100V84h10v-8h9v12h8V76h11v10h9V70h10v14h8V78h9v22Z" fill="#12122b" />
      </g>
    </svg>
  );
}

/**
 * Observing conditions for the visitor's location: Moon phase (calculated), weather from
 * Open-Meteo (optional, honest"unavailable"), and light pollution (self-reported Bortle
 * estimate or unavailable — never fabricated). Users can set their Bortle class here.
 */
export function EnvironmentPanel() {
  const { location, hydrated, setLocation, isSaving } = useLocation();
  const [snapshot, setSnapshot] = React.useState<EnvironmentSnapshot | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [nonce, setNonce] = React.useState(0);
  const [bortleSaving, setBortleSaving] = React.useState(false);

  const lat = location.latitude;
  const lng = location.longitude;
  const bortle = location.bortleEstimate;

  React.useEffect(() => {
    if (!hydrated) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ lat: String(lat), lng: String(lng) });
    if (bortle != null) params.set("bortle", String(bortle));
    (async () => {
      try {
        const res = await fetch(`/api/environment?${params.toString()}`, { signal: controller.signal });
        let data: (EnvironmentSnapshot & { ok?: boolean; error?: string }) | null = null;
        try {
          data = (await res.json()) as EnvironmentSnapshot & { ok?: boolean; error?: string };
        } catch {
          throw new Error("Conditions could not be loaded.");
        }
        if (!res.ok || !data || data.ok !== true) throw new Error(data?.error ?? "Conditions could not be loaded.");
        setSnapshot(data);
        setLoading(false);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Conditions could not be loaded.");
        setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [hydrated, lat, lng, bortle, nonce]);

  const updateBortle = async (raw: string) => {
    const value = raw === "" ? null : Number(raw);
    setBortleSaving(true);
    const result = await setLocation({
      ...location,
      bortleEstimate: value,
      bortleSource: value != null ? "user" : null,
    });
    setBortleSaving(false);
    if (result.error) setError(result.error);
  };

  const refresh = () => setNonce((n) => n + 1);

  return (
    <section
      className="surface-card cream-edge rounded-2xl p-5"
      aria-labelledby="environment-heading"
      data-testid="environment-panel"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="environment-heading" className="font-display text-xl font-semibold text-ink">
            Your environment
          </h2>
          <p className="mt-1 text-xs leading-5 text-muted">
            For {location.label} · {location.timezone}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={refresh}
          disabled={loading || !hydrated}
          data-testid="environment-refresh"
        >
          <RefreshCw className={cn("size-3.5", loading && "animate-spin")} aria-hidden="true" /> Refresh
        </Button>
      </div>

      {!hydrated || (loading && !snapshot) ? (
        <div className="mt-4 space-y-3" aria-busy="true" aria-label="Loading observing conditions">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : error && !snapshot ? (
        <ErrorState className="mt-4" title="Conditions unavailable" message={error} onRetry={refresh} />
      ) : snapshot ? (
        <div className="mt-4 space-y-4">
          {error && (
            <p role="alert" className="my-3 rounded-lg bg-warning/10 px-3.5 py-2.5 text-xs leading-5 text-warning">
              {error}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Moon phase card */}
            <div
              className="flex flex-col items-center rounded-2xl bg-abyss/45 p-4 text-center"
              data-testid="environment-moon"
            >
              <MoonIllustration illumination={snapshot.moon.illuminationPercent} />
              <h3 className="mt-2 font-display text-lg font-semibold text-ink">Moon Phase</h3>
              <p className="mt-1 font-display text-base font-semibold text-ink" data-testid="moon-phase-name">
                {snapshot.moon.phaseName}
              </p>
              <p className="mt-1.5 text-xs leading-5 text-ink-2">
                {snapshot.moon.illuminationPercent}% illuminated · altitude {formatAltitude(snapshot.moon.altitudeDeg)}{" "}
                · {Math.round(snapshot.moon.distanceKm).toLocaleString("en-GB")} km away — a bright Moon washes out
                faint targets near your horizon right now.
              </p>
            </div>

            {/* Light pollution card */}
            <div
              className="flex flex-col items-center rounded-2xl bg-abyss/45 p-4 text-center"
              data-testid="environment-light-pollution"
            >
              <LightPollutionIllustration />
              <h3 className="mt-2 font-display text-lg font-semibold text-ink">Light Pollution</h3>
              {snapshot.lightPollution.available ? (
                <p className="mt-1.5 text-sm leading-6 text-ink-2">
                  Bortle {snapshot.lightPollution.bortle} · {snapshot.lightPollution.label} —{" "}
                  {snapshot.lightPollution.note}
                </p>
              ) : (
                <p className="mt-1.5 text-sm leading-6 text-ink-2">{UNAVAILABLE_BORTLE_TEXT}</p>
              )}
              <div className="mt-3 w-full space-y-1.5 text-left">
                <label htmlFor="environment-bortle" className="block text-xs font-medium text-ink-2">
                  Your Bortle estimate (self-reported)
                </label>
                <select
                  id="environment-bortle"
                  value={location.bortleEstimate == null ? "" : String(location.bortleEstimate)}
                  onChange={(event) => void updateBortle(event.target.value)}
                  disabled={bortleSaving || isSaving}
                  data-testid="environment-bortle-select"
                  className="field-input bg-abyss/70 text-sm"
                >
                  <option value="">Not set</option>
                  {BORTLE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Weather */}
          <div className="rounded-2xl bg-abyss/45 p-4" data-testid="environment-weather">
            <p className="flex items-center gap-2 text-sm font-semibold text-ink">
              <CloudSun className="size-4 text-cyan" aria-hidden="true" /> Weather now
            </p>
            {snapshot.weather.available ? (
              <>
                <p className="mt-2 text-sm font-medium text-ink">{snapshot.weather.current.description}</p>
                <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-ink-2">
                    <Thermometer className="size-3.5 text-muted" aria-hidden="true" />
                    <dt className="text-muted">Temp</dt>
                    <dd className="ml-auto font-mono text-ink">
                      {metric(snapshot.weather.current.temperatureC, "°C", 1)}
                    </dd>
                  </div>
                  <div className="flex items-center gap-1.5 text-ink-2">
                    <CloudSun className="size-3.5 text-muted" aria-hidden="true" />
                    <dt className="text-muted">Cloud</dt>
                    <dd className="ml-auto font-mono text-ink">
                      {metric(snapshot.weather.current.cloudCoverPercent, "%")}
                    </dd>
                  </div>
                  <div className="flex items-center gap-1.5 text-ink-2">
                    <Eye className="size-3.5 text-muted" aria-hidden="true" />
                    <dt className="text-muted">Visibility</dt>
                    <dd className="ml-auto font-mono text-ink">
                      {metric(snapshot.weather.current.visibilityKm, "km", 1)}
                    </dd>
                  </div>
                  <div className="flex items-center gap-1.5 text-ink-2">
                    <Wind className="size-3.5 text-muted" aria-hidden="true" />
                    <dt className="text-muted">Wind</dt>
                    <dd className="ml-auto font-mono text-ink">
                      {metric(snapshot.weather.current.windSpeedKmh, "km/h")}
                    </dd>
                  </div>
                  <div className="flex items-center gap-1.5 text-ink-2">
                    <Droplets className="size-3.5 text-muted" aria-hidden="true" />
                    <dt className="text-muted">Humidity</dt>
                    <dd className="ml-auto font-mono text-ink">
                      {metric(snapshot.weather.current.humidityPercent, "%")}
                    </dd>
                  </div>
                </dl>
                <p className="mt-2.5 rounded-lg bg-white/[0.03] px-2.5 py-2 text-xs leading-5 text-ink-2">
                  {cloudCoverHint(snapshot.weather.current.cloudCoverPercent).label}
                </p>
                <p className="mt-2 text-[11px] leading-5 text-muted">
                  {snapshot.weather.attribution}. Weather is optional context and is never used to hide objects in the
                  Sky explorer.
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm leading-6 text-ink-2">
                Weather unavailable — {snapshot.weather.reason} Everything else on this page still works; try Refresh
                shortly.
              </p>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
