"use client";

import * as React from "react";
import { saveProfileLocation } from "./actions";
import { DEFAULT_LOCATION, isAppLocation, LOCATION_STORAGE_KEY, normalizeAppLocation, type AppLocation } from "./types";

function readStoredLocation(): AppLocation | null {
  try {
    const raw = window.localStorage.getItem(LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isAppLocation(parsed) ? normalizeAppLocation(parsed) : null;
  } catch {
    return null;
  }
}

function writeStoredLocation(location: AppLocation): void {
  try {
    window.localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(location));
  } catch {
    // Storage may be unavailable (private mode) — the in-memory location still works.
  }
}

function profilePayload(loc: AppLocation) {
  return {
    label: loc.label,
    latitude: loc.latitude,
    longitude: loc.longitude,
    timezone: loc.timezone,
    bortleEstimate: loc.bortleEstimate,
    bortleSource: loc.bortleSource,
  };
}

export type SetLocationResult = { persisted: boolean; error?: string };

type LocationContextValue = {
  location: AppLocation;
  /** False until localStorage/profile reconciliation has run on the client. */
  hydrated: boolean;
  /** True when the visitor picked a location (i.e. not the labelled default). */
  hasUserLocation: boolean;
  isSaving: boolean;
  setLocation: (location: AppLocation) => Promise<SetLocationResult>;
};

const LocationContext = React.createContext<LocationContextValue | null>(null);

export function LocationProvider({
  children,
  initialProfileLocation,
  signedIn,
}: {
  children: React.ReactNode;
  /** Location stored on the signed-in user's profile (if any). */
  initialProfileLocation: AppLocation | null;
  signedIn: boolean;
}) {
  const [location, setLocationState] = React.useState<AppLocation>(initialProfileLocation ?? DEFAULT_LOCATION);
  const [hydrated, setHydrated] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const profileRef = React.useRef(initialProfileLocation);

  React.useEffect(() => {
    // Reconcile once on mount: profile wins for signed-in users; otherwise use localStorage.
    const profile = profileRef.current;
    if (profile) {
      writeStoredLocation(profile);
      setLocationState(profile);
    } else {
      const stored = readStoredLocation();
      if (stored) {
        setLocationState(stored);
        if (signedIn) {
          // Carry a location chosen as a guest over into the new account.
          void saveProfileLocation(profilePayload(stored));
        }
      } else {
        setLocationState(DEFAULT_LOCATION);
      }
    }
    setHydrated(true);
    // Only on mount: later profile updates flow through setLocation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLocation = React.useCallback(
    async (next: AppLocation): Promise<SetLocationResult> => {
      const normalized = normalizeAppLocation(next);
      setLocationState(normalized);
      writeStoredLocation(normalized);
      if (!signedIn) return { persisted: false };
      setIsSaving(true);
      try {
        const result = await saveProfileLocation(profilePayload(normalized));
        if (!result.ok) return { persisted: false, error: result.error };
        return { persisted: result.persisted };
      } catch {
        return {
          persisted: false,
          error: "Your location could not be saved to your profile right now. It is still used in this browser.",
        };
      } finally {
        setIsSaving(false);
      }
    },
    [signedIn],
  );

  const value = React.useMemo<LocationContextValue>(
    () => ({
      location,
      hydrated,
      hasUserLocation: location.source !== "default",
      isSaving,
      setLocation,
    }),
    [location, hydrated, isSaving, setLocation],
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocation(): LocationContextValue {
  const ctx = React.useContext(LocationContext);
  if (!ctx) throw new Error("useLocation must be used inside <LocationProvider>.");
  return ctx;
}
