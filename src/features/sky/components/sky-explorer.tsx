"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useReducedMotion } from "framer-motion";
import { Loader2, Minimize2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { PublicCatalogObject } from "@/features/catalog/public";
import { getObjectStatus } from "@/features/catalog/status";
import {
  CATEGORY_META,
  OBJECT_CATEGORIES,
  type CatalogImageCredit,
  type ObjectCategory,
} from "@/features/catalog/types";
import { useLocation } from "@/features/location/location-provider";
import { DEFAULT_LOCATION } from "@/features/location/types";
import { getMoonInfo } from "@/lib/astronomy/bodies";
import { formatAltitude } from "@/lib/astronomy/coordinates";
import {
  computeConstellationSegments,
  computeSkyMarkers,
  computeSolarSky,
  computeStarGeometry,
  markerPracticalVisibility,
  skyLightPhase,
} from "../compute";
import { SelectedObjectPanel } from "./selected-object-panel";
import { SkyBoundary } from "./sky-boundary";
import { SkyFallback } from "./sky-fallback";
import { SkyHud } from "./sky-hud";
import { SkyToolbar } from "./sky-toolbar";
import type { SkyViewController } from "./sky-rig";
import { TimeDock } from "./time-dock";
import { VisibleNowList, type VisibleNowItem } from "./visible-now-list";
import { useSkyTime } from "../use-sky-time";

const SkyCanvas = dynamic(() => import("./sky-canvas"), {
  ssr: false,
  loading: () => <CanvasLoading label="Loading the 3D sky renderer…" />,
});

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") || canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function CanvasLoading({ label }: { label: string }) {
  return (
    <div
      className="absolute inset-0 flex items-center justify-center bg-[#070a1c]"
      role="status"
      aria-live="polite"
      data-testid="sky-loading"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <Loader2 className="size-7 animate-spin text-cyan" aria-hidden="true" />
        <p className="text-sm text-ink-2">{label}</p>
      </div>
    </div>
  );
}

const ALL_CATEGORIES: ObjectCategory[] = [...OBJECT_CATEGORIES];

/**
 * 3D Sky Explorer. The canvas is the hero; this component owns time, layer toggles, selection,
 * computed positions (for the panel and accessible list) and all keyboard-accessible controls.
 * The idealized sky render is never dimmed or filtered by visibility, weather or light pollution.
 */
export function SkyExplorer({
  objects,
  credits,
  signedIn,
  level,
  unlockedIds,
  initialInstantIso,
}: {
  objects: PublicCatalogObject[];
  credits: Record<string, CatalogImageCredit>;
  signedIn: boolean;
  level: number;
  unlockedIds: string[];
  /** Server render instant so the time HUD hydrates without a minute-boundary mismatch. */
  initialInstantIso?: string;
}) {
  const { location: providerLocation, hydrated } = useLocation();
  // Guests can explore the sky only for London. Signed-in visitors use their saved location.
  const location = signedIn ? providerLocation : DEFAULT_LOCATION;
  const time = useSkyTime(location.timezone, initialInstantIso);
  const prefersReduced = useReducedMotion();
  const reducedMotion = prefersReduced === true;

  const controllerRef = React.useRef<SkyViewController | null>(null);
  const explorerRef = React.useRef<HTMLDivElement | null>(null);
  const [showConstellations, setShowConstellations] = React.useState(true);
  const [showLabels, setShowLabels] = React.useState(true);
  const [enabledCategories, setEnabledCategories] = React.useState<Set<ObjectCategory>>(() => new Set(ALL_CATEGORIES));
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [visibleOpen, setVisibleOpen] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [webgl, setWebgl] = React.useState<"checking" | "ok" | "unsupported">("checking");
  const [sceneError, setSceneError] = React.useState(false);

  React.useEffect(() => {
    setWebgl(detectWebGL() ? "ok" : "unsupported");
  }, []);

  React.useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) setIsFullscreen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isFullscreen) {
        setIsFullscreen(false);
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      window.removeEventListener("keydown", onKey);
    };
  }, [isFullscreen]);

  const enterFullscreen = React.useCallback(() => {
    setIsFullscreen(true);
    const el = explorerRef.current;
    if (el && el.requestFullscreen) {
      void el.requestFullscreen().catch(() => {
        // Fallback CSS fullscreen remains active seamlessly.
      });
    }
  }, []);

  const exitFullscreen = React.useCallback(() => {
    setIsFullscreen(false);
    if (typeof document !== "undefined" && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
  }, []);

  const unlockedSet = React.useMemo(() => new Set(unlockedIds), [unlockedIds]);
  const dateMs = time.instant.getTime();
  const lat = location.latitude;
  const lng = location.longitude;
  const bortle = location.bortleEstimate;

  const point = React.useMemo(() => ({ latitude: lat, longitude: lng }), [lat, lng]);
  const date = React.useMemo(() => new Date(dateMs), [dateMs]);

  const starGeometry = React.useMemo(() => computeStarGeometry(date, point), [date, point]);
  const constellationPositions = React.useMemo(() => computeConstellationSegments(date, point), [date, point]);
  const solar = React.useMemo(() => computeSolarSky(date, point), [date, point]);
  const moonInfo = React.useMemo(() => getMoonInfo(date, point), [date, point]);
  const markers = React.useMemo(() => computeSkyMarkers(objects, date, point, solar), [objects, date, point, solar]);

  const sunAltitudeDeg = solar.sunAltitudeDeg;
  const moonIllumination = solar.moonIllumination;
  const moonAltitudeDeg = solar.moonAltitudeDeg;

  const practicalById = React.useMemo(() => {
    const conditions = { sunAltitudeDeg, moonIllumination, moonAltitudeDeg, bortle };
    const map = new Map<string, ReturnType<typeof markerPracticalVisibility>>();
    for (const marker of markers) map.set(marker.id, markerPracticalVisibility(marker, conditions));
    return map;
  }, [bortle, markers, moonAltitudeDeg, moonIllumination, sunAltitudeDeg]);

  const visibleItems: VisibleNowItem[] = React.useMemo(
    () =>
      markers.map((marker) => ({
        marker,
        practical:
          practicalById.get(marker.id) ??
          markerPracticalVisibility(marker, { sunAltitudeDeg, moonIllumination, moonAltitudeDeg, bortle }),
      })),
    [bortle, markers, moonAltitudeDeg, moonIllumination, practicalById, sunAltitudeDeg],
  );

  const categoryCounts = React.useMemo(() => {
    const counts = Object.fromEntries(OBJECT_CATEGORIES.map((category) => [category, 0])) as Record<
      ObjectCategory,
      number
    >;
    for (const object of objects) counts[object.category] += 1;
    return counts;
  }, [objects]);

  const activeMarkers = React.useMemo(
    () => markers.filter((marker) => enabledCategories.has(marker.object.category)),
    [enabledCategories, markers],
  );

  const onPick = React.useCallback((objectId: string | null) => {
    setSelectedId(objectId);
  }, []);

  const onSceneError = React.useCallback(() => setSceneError(true), []);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    const controller = controllerRef.current;
    if (!controller) return;
    let handled = true;
    switch (event.key) {
      case "ArrowLeft":
        controller.lookBy(5, 0);
        break;
      case "ArrowRight":
        controller.lookBy(-5, 0);
        break;
      case "ArrowUp":
        controller.lookBy(0, 5);
        break;
      case "ArrowDown":
        controller.lookBy(0, -5);
        break;
      case "+":
      case "=":
        controller.zoomBy(-5);
        break;
      case "-":
      case "_":
        controller.zoomBy(5);
        break;
      case "Home":
        controller.reset();
        break;
      default:
        handled = false;
    }
    if (handled) event.preventDefault();
  };

  const toggleCategory = (category: ObjectCategory) => {
    setEnabledCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  };

  const fallback = webgl === "unsupported" || sceneError;
  const preparing = !hydrated || webgl === "checking";
  const selectedMarker = selectedId ? (markers.find((marker) => marker.id === selectedId) ?? null) : null;
  const selectedPractical = selectedId ? practicalById.get(selectedId) : undefined;
  const selectedStatus = selectedMarker ? getObjectStatus(selectedMarker.object, level, unlockedSet) : null;
  const aboveHorizonCount = markers.filter((marker) => marker.aboveHorizon).length;

  return (
    <div
      ref={explorerRef}
      className={
        isFullscreen
          ? "fixed inset-0 z-50 h-dvh w-screen overflow-hidden bg-[#070a1c]"
          : "relative h-[calc(100dvh-4rem)] w-full overflow-hidden bg-[#070a1c]"
      }
      data-testid="sky-explorer"
      data-fullscreen={isFullscreen ? "true" : "false"}
      data-webgl={fallback ? "unavailable" : webgl}
    >
      {preparing ? (
        <CanvasLoading label={hydrated ? "Preparing the calculated sky…" : "Finding your location…"} />
      ) : fallback ? (
        <>
          <SkyFallback
            reason={sceneError ? "error" : "unsupported"}
            items={visibleItems}
            locationLabel={location.label}
            localLabel={time.local.fullLabel}
            locked={!signedIn}
          />
          <TimeDock
            local={time.local}
            sliderMinutes={time.sliderMinutes}
            playing={time.playing}
            speed={time.speed}
            timezone={location.timezone}
            onSliderChange={(minutes) => {
              time.pause();
              time.setMinutesOfDay(minutes);
            }}
            onShiftHours={time.shiftHours}
            onTogglePlay={time.togglePlay}
            onSpeedChange={time.setSpeed}
            onDateChange={(dateISO) => {
              time.pause();
              time.setDate(dateISO);
            }}
            onNow={time.setNow}
          />
        </>
      ) : (
        <>
          <div
            role="img"
            aria-label={`Interactive calculated sky for ${location.label} at ${time.local.fullLabel}. Stars, constellations, planets and catalog objects appear where real astronomy places them. Use the arrow keys to look around, plus and minus to zoom, and Home to reset the view. The Visible now button lists every catalog object with its altitude and visibility.`}
            tabIndex={0}
            onKeyDown={handleKeyDown}
            data-testid="sky-canvas-region"
            className="absolute inset-0 z-0 touch-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan"
          >
            <SkyBoundary onError={onSceneError}>
              <SkyCanvas
                dateMs={dateMs}
                point={point}
                objects={objects}
                markers={activeMarkers}
                solar={solar}
                starGeometry={starGeometry}
                constellationPositions={constellationPositions}
                showConstellations={showConstellations}
                showLabels={showLabels}
                enabledCategories={enabledCategories}
                selectedId={selectedId}
                onPick={onPick}
                controllerRef={controllerRef}
                reducedMotion={reducedMotion}
              />
            </SkyBoundary>
          </div>

          {isFullscreen ? (
            <button
              type="button"
              onClick={exitFullscreen}
              aria-label="Exit fullscreen"
              data-testid="sky-exit-fullscreen"
              className="fixed right-4 top-4 z-50 inline-flex items-center gap-1.5 rounded-full border border-cyan/35 bg-[#082230]/90 px-3.5 py-2 text-xs font-medium text-ink backdrop-blur-md transition-colors hover:bg-[#0e3247] focus-visible:outline-2 focus-visible:outline-cyan"
            >
              <Minimize2 className="size-4 text-cyan" aria-hidden="true" />
              Exit fullscreen
            </button>
          ) : (
            <>
              <SkyHud
                local={time.local}
                timezone={location.timezone}
                lightPhase={skyLightPhase(sunAltitudeDeg)}
                moonSummary={`${moonInfo.phaseName}, ${moonInfo.illuminationPercent}% lit · Moon at ${formatAltitude(moonAltitudeDeg)}`}
                locked={!signedIn}
                locationLabel={location.label}
              />

              <SkyToolbar
                showConstellations={showConstellations}
                showLabels={showLabels}
                onToggleConstellations={() => setShowConstellations((prev) => !prev)}
                onToggleLabels={() => setShowLabels((prev) => !prev)}
                enabledCategories={enabledCategories}
                onToggleCategory={toggleCategory}
                categoryCounts={categoryCounts}
                onResetView={() => controllerRef.current?.reset()}
                onToggleFullscreen={enterFullscreen}
                onOpenVisibleNow={() => setVisibleOpen(true)}
                visibleNowCount={aboveHorizonCount}
              />

              {!selectedMarker && (
                <p
                  className="pointer-events-none absolute bottom-[calc(3.5rem+10.5rem)] left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-full border border-cyan/30 bg-[#082230]/85 px-3.5 py-1.5 text-[11px] text-ink-2 backdrop-blur-md min-[420px]:block md:bottom-[8.5rem]"
                  data-testid="sky-hint"
                >
                  Drag to look around · Scroll or pinch to zoom · Tap an object
                </p>
              )}

              <TimeDock
                local={time.local}
                sliderMinutes={time.sliderMinutes}
                playing={time.playing}
                speed={time.speed}
                timezone={location.timezone}
                onSliderChange={(minutes) => {
                  time.pause();
                  time.setMinutesOfDay(minutes);
                }}
                onShiftHours={time.shiftHours}
                onTogglePlay={time.togglePlay}
                onSpeedChange={time.setSpeed}
                onDateChange={(dateISO) => {
                  time.pause();
                  time.setDate(dateISO);
                }}
                onNow={time.setNow}
              />

              {selectedMarker && selectedPractical && selectedStatus && (
                <SelectedObjectPanel
                  marker={selectedMarker}
                  practical={selectedPractical}
                  status={selectedStatus}
                  signedIn={signedIn}
                  level={level}
                  credit={credits[selectedMarker.id]}
                  onClose={() => setSelectedId(null)}
                />
              )}
            </>
          )}

          <Dialog open={visibleOpen} onOpenChange={setVisibleOpen}>
            <DialogContent className="max-w-xl gap-4 p-5 sm:p-6" data-testid="visible-now-dialog">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">Visible now</DialogTitle>
                <DialogDescription>
                  Every catalog object at {time.local.fullLabel} for {location.label}, sorted by calculated altitude.
                  Select an object to inspect it.
                </DialogDescription>
              </DialogHeader>
              <VisibleNowList
                items={visibleItems}
                onSelect={(objectId) => {
                  setSelectedId(objectId);
                  setVisibleOpen(false);
                }}
                testIdPrefix="sky-visible-now"
              />
              <details className="rounded-xl bg-abyss/40 px-3.5 py-2.5 text-xs text-ink-2">
                <summary className="cursor-pointer select-none font-medium text-ink focus-visible:outline-2 focus-visible:outline-cyan">
                  Category guide
                </summary>
                <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {OBJECT_CATEGORIES.map((category) => (
                    <li key={category} className="flex items-start gap-2 leading-5">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 block size-2 shrink-0 rounded-full"
                        style={{ backgroundColor: CATEGORY_META[category].accent }}
                      />
                      <span>
                        <span className="font-medium text-ink">{CATEGORY_META[category].plural}: </span>
                        {CATEGORY_META[category].description}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}
