import { Body, Equator, GeoVector, Horizon, Illumination, MoonPhase } from "astronomy-engine";
import type { Horizontal, MoonInfo, ObserverPoint, SolarBodyName, SolarObservation } from "./types";
import { normalizeDeg360, radToDeg, toObserver } from "./coordinates";

const AU_KM = 149_597_870.7;

export const SOLAR_BODY_ORDER: readonly SolarBodyName[] = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
] as const;

const BODY_BY_NAME: Record<SolarBodyName, Body> = {
  Sun: Body.Sun,
  Moon: Body.Moon,
  Mercury: Body.Mercury,
  Venus: Body.Venus,
  Mars: Body.Mars,
  Jupiter: Body.Jupiter,
  Saturn: Body.Saturn,
  Uranus: Body.Uranus,
  Neptune: Body.Neptune,
};

function illuminationInfo(body: Body, date: Date) {
  try {
    const info = Illumination(body, date);
    return {
      magnitude: Number.isFinite(info.mag) ? info.mag : null,
      distanceAu: Number.isFinite(info.geo_dist) ? info.geo_dist : null,
      distanceKm: Number.isFinite(info.geo_dist) ? info.geo_dist * AU_KM : null,
      phaseFraction: Number.isFinite(info.phase_fraction) ? info.phase_fraction : null,
      phaseAngleDeg: Number.isFinite(info.phase_angle) ? info.phase_angle : null,
    };
  } catch {
    return { magnitude: null, distanceAu: null, distanceKm: null, phaseFraction: null, phaseAngleDeg: null };
  }
}

/**
 * Topocentric observation of a Solar System body: airless horizontal coordinates (matching JPL
 * Horizons apparent az/el), of-date RA/Dec, and current apparent magnitude / distance / phase.
 */
export function getSolarObservation(name: SolarBodyName, date: Date, point: ObserverPoint): SolarObservation {
  const observer = toObserver(point);
  const body = BODY_BY_NAME[name];
  const eq = Equator(body, date, observer, true, true);
  const h = Horizon(date, observer, eq.ra, eq.dec);
  const extra = illuminationInfo(body, date);
  return {
    body: name,
    horizontal: { altitude: h.altitude, azimuth: normalizeDeg360(h.azimuth) },
    raHours: eq.ra,
    decDeg: eq.dec,
    ...extra,
  };
}

/** All nine Solar System bodies at one instant and place. */
export function getAllSolarObservations(date: Date, point: ObserverPoint): SolarObservation[] {
  return SOLAR_BODY_ORDER.map((name) => getSolarObservation(name, date, point));
}

/** Sun altitude only (used by visibility and event calculations). Airless geometric altitude. */
export function sunAltitude(date: Date, point: ObserverPoint): number {
  const observer = toObserver(point);
  const eq = Equator(Body.Sun, date, observer, true, true);
  return Horizon(date, observer, eq.ra, eq.dec).altitude;
}

/** Moon horizontal position (airless). */
export function moonHorizontal(date: Date, point: ObserverPoint): Horizontal {
  const observer = toObserver(point);
  const eq = Equator(Body.Moon, date, observer, true, true);
  const h = Horizon(date, observer, eq.ra, eq.dec);
  return { altitude: h.altitude, azimuth: normalizeDeg360(h.azimuth) };
}

/** Moon phase angle in degrees (0 = new, 90 = first quarter, 180 = full, 270 = last quarter). */
export function moonPhaseAngle(date: Date): number {
  return normalizeDeg360(MoonPhase(date));
}

const MOON_PHASE_NAMES: MoonInfo["phaseName"][] = [
  "New Moon",
  "Waxing Crescent",
  "First Quarter",
  "Waxing Gibbous",
  "Full Moon",
  "Waning Gibbous",
  "Last Quarter",
  "Waning Crescent",
];

/** Standard eight-part moon phase name from the phase angle in degrees. */
export function moonPhaseName(phaseAngleDeg: number): MoonInfo["phaseName"] {
  const angle = normalizeDeg360(phaseAngleDeg);
  // Each named phase covers 45°, centred on 0/90/180/270.
  const index = Math.floor((angle + 22.5) / 45) % 8;
  return MOON_PHASE_NAMES[index];
}

/**
 * Moon phase, illumination, distance and horizontal position at an instant and place.
 * Illumination fraction comes from Astronomy Engine's `Illumination` model.
 */
export function getMoonInfo(date: Date, point: ObserverPoint): MoonInfo {
  const observer = toObserver(point);
  const phaseAngleDeg = moonPhaseAngle(date);
  const illum = Illumination(Body.Moon, date);
  const illumination = Math.min(1, Math.max(0, illum.phase_fraction));
  const eq = Equator(Body.Moon, date, observer, true, true);
  const h = Horizon(date, observer, eq.ra, eq.dec);
  return {
    phaseAngleDeg,
    illumination,
    phaseName: moonPhaseName(phaseAngleDeg),
    distanceKm: illum.geo_dist * AU_KM,
    horizontal: { altitude: h.altitude, azimuth: normalizeDeg360(h.azimuth) },
    illuminationPercent: Math.round(illumination * 100),
  };
}

/** Fast illumination + altitude query for visibility and event sampling. */
export function moonIlluminationAndAltitude(
  date: Date,
  point: ObserverPoint,
): { illumination: number; altitudeDeg: number } {
  const illumination = Math.min(1, Math.max(0, Illumination(Body.Moon, date).phase_fraction));
  return { illumination, altitudeDeg: moonHorizontal(date, point).altitude };
}

/**
 * Geocentric geometric position (J2000 equatorial, degrees) of a body, computed from
 * Astronomy Engine's Earth-centred vector. Used for planet-to-planet geometry.
 */
export function geocentricJ2000RaDec(body: Body, date: Date): { raDeg: number; decDeg: number } {
  const v = GeoVector(body, date, true);
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return {
    raDeg: normalizeDeg360(radToDeg(Math.atan2(v.y, v.x))),
    decDeg: radToDeg(Math.asin(Math.max(-1, Math.min(1, v.z / len)))),
  };
}
