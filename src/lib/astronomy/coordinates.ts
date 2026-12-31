import { Body, Equator, Horizon, Observer, Rotation_EQJ_HOR, type RotationMatrix } from "astronomy-engine";
import type { ObserverPoint, SolarBodyName } from "./types";
import type { Horizontal } from "./types";

export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function degToRad(deg: number): number {
  return deg * DEG2RAD;
}

export function radToDeg(rad: number): number {
  return rad * RAD2DEG;
}

/** Normalize an angle to [0, 360). */
export function normalizeDeg360(deg: number): number {
  const value = deg % 360;
  return value < 0 ? value + 360 : value;
}

/** Normalize an angle to (-180, 180]. */
export function normalizeDeg180(deg: number): number {
  const value = normalizeDeg360(deg);
  return value > 180 ? value - 360 : value;
}

/** Smallest absolute difference between two angles in degrees (0–180). */
export function angularDifferenceDeg(a: number, b: number): number {
  return Math.abs(normalizeDeg180(a - b));
}

/** Create an Astronomy Engine observer at sea level. */
export function toObserver(point: ObserverPoint): Observer {
  return new Observer(point.latitude, point.longitude, 0);
}

export type Vec3 = { x: number; y: number; z: number };

/**
 * Render-space unit vector for horizontal coordinates.
 * +X = East, +Y = zenith, −Z = North. (Three.js camera at the origin looks down −Z = North.)
 */
export function horizontalToVector3(altitudeDeg: number, azimuthDeg: number): Vec3 {
  const alt = degToRad(altitudeDeg);
  const az = degToRad(azimuthDeg);
  const c = Math.cos(alt);
  return { x: c * Math.sin(az), y: Math.sin(alt), z: -c * Math.cos(az) };
}

/** Inverse of {@link horizontalToVector3}. */
export function vector3ToHorizontal(v: Vec3): Horizontal {
  const length = Math.hypot(v.x, v.y, v.z) || 1;
  const y = clamp(v.y / length, -1, 1);
  return {
    altitude: radToDeg(Math.asin(y)),
    azimuth: normalizeDeg360(radToDeg(Math.atan2(v.x, -v.z))),
  };
}

/** J2000 equatorial unit vector. */
export function raDecToVector3(raDeg: number, decDeg: number): Vec3 {
  const ra = degToRad(raDeg);
  const dec = degToRad(decDeg);
  const c = Math.cos(dec);
  return { x: c * Math.cos(ra), y: c * Math.sin(ra), z: Math.sin(dec) };
}

/** Angular separation between two J2000 RA/Dec positions in degrees. */
export function separationDeg(ra1Deg: number, dec1Deg: number, ra2Deg: number, dec2Deg: number): number {
  const a = raDecToVector3(ra1Deg, dec1Deg);
  const b = raDecToVector3(ra2Deg, dec2Deg);
  const dot = clamp(a.x * b.x + a.y * b.y + a.z * b.z, -1, 1);
  return radToDeg(Math.acos(dot));
}

export type HorizontalTransform = {
  /** EQJ → horizontal rotation matrix used by Astronomy Engine (x = north·cos alt, y = −east·cos alt, z = up). */
  matrix: RotationMatrix;
};

/**
 * Precompute the J2000 → horizontal rotation for a time and observer.
 * Use with {@link rotateJ2000ToHorizontal} to transform many fixed stars cheaply.
 */
export function horizontalTransform(date: Date, point: ObserverPoint): HorizontalTransform {
  return { matrix: Rotation_EQJ_HOR(date, toObserver(point)) };
}

/**
 * Transform a J2000 RA/Dec position to horizontal coordinates using a precomputed transform.
 * This path is geometric (no atmospheric refraction) and matches JPL Horizons "airless" apparent
 * positions to well within 0.1° — see the Horizons fixture tests.
 */
export function rotateJ2000ToHorizontal(raDeg: number, decDeg: number, transform: HorizontalTransform): Horizontal {
  const v = raDecToVector3(raDeg, decDeg);
  const m = transform.matrix.rot;
  // Astronomy Engine stores rotation matrices column-major in use (see RotateVector):
  // result.i = rot[0][i]*x + rot[1][i]*y + rot[2][i]*z.
  // Its horizontal frame is: x = toward north, y = toward west, z = toward zenith.
  const x = m[0][0] * v.x + m[1][0] * v.y + m[2][0] * v.z;
  const y = m[0][1] * v.x + m[1][1] * v.y + m[2][1] * v.z;
  const z = m[0][2] * v.x + m[1][2] * v.y + m[2][2] * v.z;
  return {
    altitude: radToDeg(Math.asin(clamp(z, -1, 1))),
    azimuth: normalizeDeg360(radToDeg(Math.atan2(-y, x))),
  };
}

/** Convenience single-position helper around {@link horizontalTransform}. */
export function horizontalFromJ2000(raDeg: number, decDeg: number, date: Date, point: ObserverPoint): Horizontal {
  return rotateJ2000ToHorizontal(raDeg, decDeg, horizontalTransform(date, point));
}

export const SOLAR_BODIES: readonly SolarBodyName[] = [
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

export function bodyFromName(name: SolarBodyName): Body {
  const map: Record<SolarBodyName, Body> = {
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
  return map[name];
}

/**
 * Topocentric, of-date apparent equatorial position and horizontal coordinates for a Solar System
 * body, computed without atmospheric refraction (consistent with the Horizons fixtures).
 */
export function bodyHorizontal(
  name: SolarBodyName,
  date: Date,
  point: ObserverPoint,
): { horizontal: Horizontal; raHours: number; decDeg: number } {
  const observer = toObserver(point);
  const eq = Equator(bodyFromName(name), date, observer, true, true);
  const h = Horizon(date, observer, eq.ra, eq.dec);
  return {
    horizontal: { altitude: h.altitude, azimuth: normalizeDeg360(h.azimuth) },
    raHours: eq.ra,
    decDeg: eq.dec,
  };
}

const COMPASS_16 = [
  "N",
  "NNE",
  "NE",
  "ENE",
  "E",
  "ESE",
  "SE",
  "SSE",
  "S",
  "SSW",
  "SW",
  "WSW",
  "W",
  "WNW",
  "NW",
  "NNW",
] as const;

/** 16-point compass direction for an azimuth (0° = North, clockwise). */
export function compassDirection(azimuthDeg: number): string {
  const idx = Math.round(normalizeDeg360(azimuthDeg) / 22.5) % 16;
  return COMPASS_16[idx];
}

/** Format an altitude like "+32.1°" / "−4.2°". */
export function formatAltitude(altitudeDeg: number): string {
  const rounded = Math.round(altitudeDeg * 10) / 10;
  const sign = rounded > 0 ? "+" : rounded < 0 ? "−" : "";
  return `${sign}${Math.abs(rounded).toFixed(1)}°`;
}

/** Format an azimuth like "110.3° (ESE)". */
export function formatAzimuth(azimuthDeg: number): string {
  const az = normalizeDeg360(azimuthDeg);
  return `${az.toFixed(1)}° (${compassDirection(az)})`;
}
