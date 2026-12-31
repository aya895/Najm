import { describe, expect, it } from "vitest";
import { CATALOG_OBJECTS } from "@/content/catalog";
import { toPublicCatalog } from "@/features/catalog/public";
import {
  brightNamedStars,
  bvToRgb,
  computeConstellationSegments,
  computeSkyMarkers,
  computeSolarSky,
  computeStarGeometry,
  constellationLabels,
  markerPracticalVisibility,
  SKY_CONSTELLATIONS,
  SKY_STARS,
  skyLightPhase,
  starSizePx,
} from "@/features/sky/compute";

const LONDON = { latitude: 51.5072, longitude: -0.1276 };
const DATE = new Date("2026-12-27T22:00:00Z");
const PUBLIC_OBJECTS = toPublicCatalog(CATALOG_OBJECTS);

describe("sky dataset and geometry", () => {
  it("loads the bundled star and constellation catalogues", () => {
    expect(SKY_STARS.length).toBeGreaterThanOrEqual(5000);
    expect(SKY_CONSTELLATIONS).toHaveLength(88);
    expect(constellationLabels()).toHaveLength(88);
    expect(constellationLabels().every((label) => label.name.length > 0 && Number.isFinite(label.raDeg) && Number.isFinite(label.decDeg))).toBe(true);
    expect(brightNamedStars().length).toBeGreaterThan(10);
    expect(brightNamedStars().every((star) => star.name != null && star.mag <= 1.5)).toBe(true);
  });

  it("projects every star into finite unit vectors and finite colour/size attributes", () => {
    const geometry = computeStarGeometry(DATE, LONDON);
    expect(geometry.count).toBe(SKY_STARS.length);
    expect(geometry.positions).toHaveLength(SKY_STARS.length * 3);
    expect(geometry.colors).toHaveLength(SKY_STARS.length * 3);
    expect(geometry.sizes).toHaveLength(SKY_STARS.length);
    for (let i = 0; i < geometry.count; i++) {
      const x = geometry.positions[i * 3];
      const y = geometry.positions[i * 3 + 1];
      const z = geometry.positions[i * 3 + 2];
      expect(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)).toBe(true);
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 4);
      for (let c = 0; c < 3; c++) {
        const channel = geometry.colors[i * 3 + c];
        expect(channel).toBeGreaterThanOrEqual(0);
        expect(channel).toBeLessThanOrEqual(1);
      }
      expect(geometry.sizes[i]).toBeGreaterThanOrEqual(1.55);
      expect(geometry.sizes[i]).toBeLessThanOrEqual(7.8);
    }
  });

  it("projects constellation segments as pairs of vertices and changes with sidereal rotation", () => {
    const a = computeConstellationSegments(DATE, LONDON);
    const b = computeConstellationSegments(new Date(DATE.getTime() + 3 * 3_600_000), LONDON);
    expect(a.length).toBeGreaterThan(100);
    expect(a.length % 6).toBe(0);
    expect(a.every((value) => Number.isFinite(value))).toBe(true);
    expect(Array.from(a)).not.toEqual(Array.from(b));
  });

  it("maps B-V colour to clamped RGB and magnitude to bounded point sizes", () => {
    const blue = bvToRgb(-0.3);
    const red = bvToRgb(1.8);
    expect(blue.every((v) => v >= 0 && v <= 1)).toBe(true);
    expect(red.every((v) => v >= 0 && v <= 1)).toBe(true);
    expect(blue[2]).toBeGreaterThan(blue[0]);
    expect(red[0]).toBeGreaterThan(red[2]);
    expect(starSizePx(-1.5)).toBeGreaterThan(starSizePx(3));
    expect(starSizePx(20)).toBe(1.55);
    expect(starSizePx(-20)).toBe(7.8);
    expect(bvToRgb(Number.NaN)).toEqual(bvToRgb(0.65));
  });
});

describe("sky markers and practical visibility", () => {
  it("returns all 25 catalog objects with finite horizontal coordinates and consistent horizon flags", () => {
    const solar = computeSolarSky(DATE, LONDON);
    const markers = computeSkyMarkers(PUBLIC_OBJECTS, DATE, LONDON, solar);
    expect(markers).toHaveLength(25);
    expect(new Set(markers.map((marker) => marker.id)).size).toBe(25);
    for (const marker of markers) {
      expect(Number.isFinite(marker.horizontal.altitude)).toBe(true);
      expect(Number.isFinite(marker.horizontal.azimuth)).toBe(true);
      expect(marker.aboveHorizon).toBe(marker.horizontal.altitude > 0);
      expect(Math.hypot(marker.vector.x, marker.vector.y, marker.vector.z)).toBeCloseTo(1, 4);
    }
  });

  it("uses live solar positions for Sun, Moon and planets", () => {
    const solar = computeSolarSky(DATE, LONDON);
    const markers = computeSkyMarkers(PUBLIC_OBJECTS, DATE, LONDON, solar);
    const byId = new Map(markers.map((marker) => [marker.id, marker]));
    expect(byId.get("sun")?.horizontal.altitude).toBeCloseTo(solar.byBody.Sun.horizontal.altitude, 6);
    expect(byId.get("moon")?.horizontal.altitude).toBeCloseTo(solar.byBody.Moon.horizontal.altitude, 6);
    expect(byId.get("jupiter")?.horizontal.altitude).toBeCloseTo(solar.byBody.Jupiter.horizontal.altitude, 6);
    expect(byId.get("mars")).toBeDefined();
  });

  it("computes practical visibility separately for every marker with reasons and provenance, and never as visually observable for black holes", () => {
    const solar = computeSolarSky(DATE, LONDON);
    const markers = computeSkyMarkers(PUBLIC_OBJECTS, DATE, LONDON, solar);
    const conditions = {
      sunAltitudeDeg: solar.sunAltitudeDeg,
      moonIllumination: solar.moonIllumination,
      moonAltitudeDeg: solar.moonAltitudeDeg,
      bortle: 5,
    };
    for (const marker of markers) {
      const practical = markerPracticalVisibility(marker, conditions);
      expect(practical.reasons.length).toBeGreaterThan(0);
      expect(practical.provenance.length).toBeGreaterThan(0);
      if (marker.object.kind === "black-hole") {
        expect(practical.status).not.toBe("observable");
        expect(practical.summary.toLowerCase()).toContain("black holes emit no detectable visible light");
        expect(practical.reasons.join(" ").toLowerCase()).toContain("radio");
      }
    }
  });

  it("labels the light phase from the Sun altitude", () => {
    expect(skyLightPhase(5)).toMatch(/Daytime/);
    expect(skyLightPhase(-3)).toBe("Civil twilight");
    expect(skyLightPhase(-10)).toBe("Nautical twilight");
    expect(skyLightPhase(-15)).toBe("Astronomical twilight");
    expect(skyLightPhase(-25)).toMatch(/^Night/);
  });
});
