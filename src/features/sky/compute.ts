import constellationsJson from "@/content/sky/constellations.json";
import starsJson from "@/content/sky/stars.json";
import type { PublicCatalogObject } from "@/features/catalog/public";
import { getAllSolarObservations } from "@/lib/astronomy/bodies";
import {
  horizontalFromJ2000,
  horizontalToVector3,
  horizontalTransform,
  raDecToVector3,
  rotateJ2000ToHorizontal,
  type Vec3,
} from "@/lib/astronomy/coordinates";
import type { Horizontal, ObserverPoint, SolarObservation } from "@/lib/astronomy/types";
import { classifyPracticalVisibility } from "@/lib/astronomy/visibility";
import type { PracticalVisibility } from "@/lib/astronomy/types";

export type StarRecord = {
  hip: number;
  /** Right ascension in sidereal hours (J2000). */
  ra: number;
  dec: number;
  mag: number;
  bv: number;
  name: string | null;
  con: string;
};

export type ConstellationRecord = {
  id: string;
  name: string;
  /** Polylines of [raDeg, decDeg] J2000 points. */
  segs: [number, number][][];
};

export const SKY_STARS = starsJson as StarRecord[];
export const SKY_CONSTELLATIONS = constellationsJson as ConstellationRecord[];

/** B−V colour index → approximate RGB (0..1) using a black-body temperature approximation. */
export function bvToRgb(bv: number): [number, number, number] {
  const index = Math.min(2.0, Math.max(-0.4, Number.isFinite(bv) ? bv : 0.65));
  const kelvin = 4600 * (1 / (0.92 * index + 1.7) + 1 / (0.92 * index + 0.62));
  const t = kelvin / 100;
  let r: number;
  let g: number;
  let b: number;
  if (t <= 66) {
    r = 255;
    g = 99.47 * Math.log(t) - 161.12;
  } else {
    r = 329.7 * Math.pow(t - 60, -0.1332);
    g = 288.12 * Math.pow(t - 60, -0.0755);
  }
  if (t >= 66) b = 255;
  else if (t <= 19) b = 0;
  else b = 138.52 * Math.log(t - 10) - 305.04;
  const clamp = (v: number) => Math.min(255, Math.max(0, v)) / 255;
  return [clamp(r), clamp(g), clamp(b)];
}

/** Point size in device-independent pixels from apparent magnitude (boosted slightly for clarity). */
export function starSizePx(mag: number): number {
  return Math.min(7.8, Math.max(1.55, 1.5 + (6.5 - mag) * 0.78));
}

export type StarGeometry = {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  count: number;
};

/** Project every catalogued star to horizontal unit vectors for an instant and place. */
export function computeStarGeometry(date: Date, point: ObserverPoint): StarGeometry {
  const transform = horizontalTransform(date, point);
  const count = SKY_STARS.length;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const star = SKY_STARS[i];
    const h = rotateJ2000ToHorizontal(star.ra * 15, star.dec, transform);
    const v = horizontalToVector3(h.altitude, h.azimuth);
    positions[i * 3] = v.x;
    positions[i * 3 + 1] = v.y;
    positions[i * 3 + 2] = v.z;
    const rgb = bvToRgb(star.bv);
    colors[i * 3] = rgb[0];
    colors[i * 3 + 1] = rgb[1];
    colors[i * 3 + 2] = rgb[2];
    sizes[i] = starSizePx(star.mag);
  }
  return { positions, colors, sizes, count };
}

/** Project all constellation stick-figure segments to horizontal space (pairs of vertices). */
export function computeConstellationSegments(date: Date, point: ObserverPoint): Float32Array {
  const transform = horizontalTransform(date, point);
  const segments: number[] = [];
  for (const constellation of SKY_CONSTELLATIONS) {
    for (const polyline of constellation.segs) {
      for (let i = 0; i < polyline.length - 1; i++) {
        const a = rotateJ2000ToHorizontal(polyline[i][0], polyline[i][1], transform);
        const b = rotateJ2000ToHorizontal(polyline[i + 1][0], polyline[i + 1][1], transform);
        const va = horizontalToVector3(a.altitude, a.azimuth);
        const vb = horizontalToVector3(b.altitude, b.azimuth);
        segments.push(va.x, va.y, va.z, vb.x, vb.y, vb.z);
      }
    }
  }
  return new Float32Array(segments);
}

export type ConstellationLabel = { id: string; name: string; raDeg: number; decDeg: number };

let cachedConstellationLabels: ConstellationLabel[] | null = null;

/** Representative J2000 direction for each constellation (normalized mean of its vertices). */
export function constellationLabels(): ConstellationLabel[] {
  if (cachedConstellationLabels) return cachedConstellationLabels;
  cachedConstellationLabels = SKY_CONSTELLATIONS.map((constellation) => {
    let x = 0;
    let y = 0;
    let z = 0;
    for (const polyline of constellation.segs) {
      for (const [raDeg, decDeg] of polyline) {
        const v = raDecToVector3(raDeg, decDeg);
        x += v.x;
        y += v.y;
        z += v.z;
      }
    }
    const len = Math.hypot(x, y, z) || 1;
    return {
      id: constellation.id,
      name: constellation.name,
      raDeg: (Math.atan2(y / len, x / len) * 180) / Math.PI,
      decDeg: (Math.asin(Math.max(-1, Math.min(1, z / len))) * 180) / Math.PI,
    };
  });
  return cachedConstellationLabels;
}

export type SolarSky = {
  /** Observations keyed by solar body name. */
  byBody: Record<string, SolarObservation>;
  sunAltitudeDeg: number;
  moonIllumination: number;
  moonAltitudeDeg: number;
  list: SolarObservation[];
};

export function computeSolarSky(date: Date, point: ObserverPoint): SolarSky {
  const list = getAllSolarObservations(date, point);
  const byBody: Record<string, SolarObservation> = {};
  for (const obs of list) byBody[obs.body] = obs;
  return {
    byBody,
    list,
    sunAltitudeDeg: byBody.Sun?.horizontal.altitude ?? -90,
    moonIllumination: byBody.Moon?.phaseFraction ?? 0,
    moonAltitudeDeg: byBody.Moon?.horizontal.altitude ?? -90,
  };
}

export type SkyMarker = {
  id: string;
  object: PublicCatalogObject;
  horizontal: Horizontal;
  vector: Vec3;
  aboveHorizon: boolean;
};

/**
 * Horizontal positions for all 25 catalog objects: solar-anchored ones from the live solar
 * observations, fixed ones precessed from J2000. Idealized geometric positions (no refraction).
 */
export function computeSkyMarkers(
  objects: readonly PublicCatalogObject[],
  date: Date,
  point: ObserverPoint,
  solar: SolarSky,
): SkyMarker[] {
  return objects.map((object) => {
    let horizontal: Horizontal;
    if (object.sky.kind === "solar") {
      horizontal = solar.byBody[object.sky.body]?.horizontal ?? { altitude: -90, azimuth: 0 };
    } else {
      horizontal = horizontalFromJ2000(object.sky.raDeg, object.sky.decDeg, date, point);
    }
    return {
      id: object.id,
      object,
      horizontal,
      vector: horizontalToVector3(horizontal.altitude, horizontal.azimuth),
      aboveHorizon: horizontal.altitude > 0,
    };
  });
}

export type SkyConditions = {
  sunAltitudeDeg: number;
  moonIllumination: number;
  moonAltitudeDeg: number;
  bortle: number | null;
};

/** Practical (real-world) visibility for a marker. Never used to hide or dim the 3D sky. */
export function markerPracticalVisibility(marker: SkyMarker, conditions: SkyConditions): PracticalVisibility {
  return classifyPracticalVisibility({
    kind: marker.object.kind,
    altitudeDeg: marker.horizontal.altitude,
    sunAltitudeDeg: conditions.sunAltitudeDeg,
    magnitude: marker.object.magnitude,
    bortle: conditions.bortle,
    moonIllumination: conditions.moonIllumination,
    moonAltitudeDeg: conditions.moonAltitudeDeg,
    cloudCoverPct: null,
  });
}

/** Night/twilight context line for the sky HUD (calculated, not a photo). */
export function skyLightPhase(sunAltitudeDeg: number): string {
  if (sunAltitudeDeg > 0) return "Daytime — Sun above the horizon";
  if (sunAltitudeDeg > -6) return "Civil twilight";
  if (sunAltitudeDeg > -12) return "Nautical twilight";
  if (sunAltitudeDeg > -18) return "Astronomical twilight";
  return "Night — Sun more than 18° below the horizon";
}

/** Named bright stars worth labelling on the canvas (mag <= 1.5). */
export function brightNamedStars(): StarRecord[] {
  return SKY_STARS.filter((star) => star.name != null && star.mag <= 1.5);
}

export function starHorizontal(star: StarRecord, date: Date, point: ObserverPoint): Horizontal {
  return horizontalFromJ2000(star.ra * 15, star.dec, date, point);
}
