import { describe, expect, it } from "vitest";
import { SearchMoonPhase } from "astronomy-engine";
import horizons from "@/lib/astronomy/fixtures/horizons.json";
import { getAllSolarObservations, getMoonInfo, getSolarObservation, moonPhaseAngle, moonPhaseName } from "@/lib/astronomy/bodies";
import {
  bodyHorizontal,
  compassDirection,
  formatAltitude,
  formatAzimuth,
  horizontalFromJ2000,
  horizontalToVector3,
  normalizeDeg180,
  normalizeDeg360,
  separationDeg,
  vector3ToHorizontal,
} from "@/lib/astronomy/coordinates";
import {
  addDaysISO,
  formatLocalDateTime,
  isValidTimeZone,
  localDateISO,
  localDayBoundsUtc,
  localParts,
  localTimeHHMM,
  resolveLocalToUtc,
  roundToMinutes,
} from "@/lib/astronomy/time";
import { classifyPracticalVisibility } from "@/lib/astronomy/visibility";
import type { ObserverPoint, SolarBodyName } from "@/lib/astronomy/types";
import type { VisibilityInput } from "@/lib/astronomy/types";

const LONDON: ObserverPoint = { latitude: 51.5072, longitude: -0.1276 };
const SYDNEY: ObserverPoint = { latitude: -33.8688, longitude: 151.2093 };

describe("time zones and DST", () => {
  it("resolves London winter and summer wall-clock times to UTC", () => {
    expect(resolveLocalToUtc("2027-01-15", "22:00", "Europe/London").toISOString()).toBe("2027-01-15T22:00:00.000Z");
    expect(resolveLocalToUtc("2027-07-01", "22:00", "Europe/London").toISOString()).toBe("2027-07-01T21:00:00.000Z");
  });

  it("handles a US spring-forward gap by shifting forward and fall-back by choosing the earlier offset", () => {
    // 2027-03-14 02:30 does not exist in New York → shifted to 03:30 EDT = 07:30Z.
    expect(resolveLocalToUtc("2027-03-14", "02:30", "America/New_York").toISOString()).toBe("2027-03-14T07:30:00.000Z");
    // 2027-11-07 01:30 happens twice → earlier (EDT, UTC-4) instant = 05:30Z.
    expect(resolveLocalToUtc("2027-11-07", "01:30", "America/New_York").toISOString()).toBe("2027-11-07T05:30:00.000Z");
  });

  it("computes 23-hour and 25-hour local days across DST", () => {
    const spring = localDayBoundsUtc("2027-03-14", "America/New_York");
    expect((spring.end.getTime() - spring.start.getTime()) / 3_600_000).toBe(23);
    const autumn = localDayBoundsUtc("2027-11-07", "America/New_York");
    expect((autumn.end.getTime() - autumn.start.getTime()) / 3_600_000).toBe(25);
    const normal = localDayBoundsUtc("2027-06-01", "Europe/London");
    expect((normal.end.getTime() - normal.start.getTime()) / 3_600_000).toBe(24);
  });

  it("round-trips local wall-clock values through toLocalInputValue/fromLocalInputValue semantics", () => {
    const winter = resolveLocalToUtc("2026-12-26", "22:00", "Europe/London");
    expect(formatLocalDateTime(winter, "Europe/London")).toBe("Sat, 26 Dec 2026 · 22:00 (GMT)");
    expect(localDateISO(winter, "Europe/London")).toBe("2026-12-26");
    expect(localTimeHHMM(winter, "Europe/London")).toBe("22:00");
    const parts = localParts(winter, "Europe/London");
    expect(parts.weekdayShort).toBe("Sat");
    expect(parts.dayNumber).toBe(26);
    expect(parts.monthShort).toBe("Dec");
    expect(parts.zoneAbbr).toBe("GMT");

    const summer = resolveLocalToUtc("2027-07-01", "21:30", "Europe/London");
    expect(localParts(summer, "Europe/London").timeLabel).toBe("21:30");
    expect(localParts(summer, "Europe/London").zoneAbbr).toBe("BST");

    // A late-evening UTC instant is already the next calendar day in Sydney (UTC+10 in June).
    const instant = new Date("2027-06-01T15:30:00Z");
    expect(localDateISO(instant, "Europe/London")).toBe("2027-06-01");
    expect(localDateISO(instant, "Australia/Sydney")).toBe("2027-06-02");
    expect(localTimeHHMM(instant, "Australia/Sydney")).toBe("01:30");
  });

  it("keeps half-hour and 45-minute offset zones correct", () => {
    // India is UTC+5:30 year-round.
    expect(resolveLocalToUtc("2027-01-01", "00:00", "Asia/Kolkata").toISOString()).toBe("2026-12-31T18:30:00.000Z");
    // Nepal is UTC+5:45.
    expect(resolveLocalToUtc("2027-01-01", "00:00", "Asia/Kathmandu").toISOString()).toBe("2026-12-31T18:15:00.000Z");
    // Chatham Islands observe DST in January (UTC+13:45).
    expect(resolveLocalToUtc("2027-01-01", "12:00", "Pacific/Chatham").toISOString()).toBe("2026-12-31T22:15:00.000Z");
  });

  it("validates time zones and rejects garbage", () => {
    expect(isValidTimeZone("Europe/London")).toBe(true);
    expect(isValidTimeZone("Mars/Olympus_Mons")).toBe(false);
    expect(() => resolveLocalToUtc("2027-01-01", "12:00", "Not/AZone")).toThrow(/Invalid IANA/);
  });

  it("adds calendar days across month and year boundaries", () => {
    expect(addDaysISO("2027-02-28", 1)).toBe("2027-03-01");
    expect(addDaysISO("2027-12-31", 1)).toBe("2028-01-01");
    expect(addDaysISO("2028-03-01", -1)).toBe("2028-02-29");
  });

  it("rounds to the nearest 5-minute step by default and supports custom steps", () => {
    expect(roundToMinutes(new Date("2027-01-01T22:08:00Z")).toISOString()).toBe("2027-01-01T22:10:00.000Z");
    expect(roundToMinutes(new Date("2027-01-01T22:07:00Z"), 15).toISOString()).toBe("2027-01-01T22:00:00.000Z");
    expect(roundToMinutes(new Date("2027-01-01T22:07:00Z"), 5).toISOString()).toBe("2027-01-01T22:05:00.000Z");
  });
});

describe("coordinate helpers", () => {
  it("normalizes angles", () => {
    expect(normalizeDeg360(-10)).toBe(350);
    expect(normalizeDeg360(370)).toBe(10);
    expect(normalizeDeg180(190)).toBe(-170);
    expect(normalizeDeg180(-190)).toBe(170);
    expect(normalizeDeg180(180)).toBe(180);
  });

  it("round-trips horizontal ↔ render vectors", () => {
    for (const [alt, az] of [
      [0, 0],
      [0, 90],
      [45, 180],
      [30, 270],
      [89, 123],
      [-20, 300],
    ] as const) {
      const v = horizontalToVector3(alt, az);
      // Unit length.
      expect(Math.hypot(v.x, v.y, v.z)).toBeCloseTo(1, 10);
      const back = vector3ToHorizontal(v);
      expect(back.altitude).toBeCloseTo(alt, 8);
      const diff = Math.abs(normalizeDeg180(back.azimuth - az));
      expect(diff).toBeLessThan(1e-7);
    }
    // Frame convention: +X East, +Y zenith, −Z North.
    expect(horizontalToVector3(0, 0)).toEqual({ x: 0, y: 0, z: -1 });
    expect(horizontalToVector3(0, 90).x).toBeCloseTo(1, 12);
    expect(horizontalToVector3(90, 0).y).toBeCloseTo(1, 12);
  });

  it("formats compass directions and readouts", () => {
    expect(compassDirection(0)).toBe("N");
    expect(compassDirection(45)).toBe("NE");
    expect(compassDirection(90)).toBe("E");
    expect(compassDirection(180)).toBe("S");
    expect(compassDirection(270)).toBe("W");
    expect(compassDirection(349)).toBe("N");
    expect(compassDirection(350)).toBe("N");
    expect(compassDirection(120)).toBe("ESE");
    expect(formatAltitude(32.14)).toBe("+32.1°");
    expect(formatAltitude(-4.26)).toBe("−4.3°");
    expect(formatAltitude(0)).toBe("0.0°");
    expect(formatAzimuth(110.3)).toBe("110.3° (ESE)");
    expect(formatAzimuth(-90)).toBe("270.0° (W)");
  });

  it("computes angular separation", () => {
    expect(separationDeg(0, 0, 0, 0)).toBeCloseTo(0, 10);
    expect(separationDeg(0, 0, 90, 0)).toBeCloseTo(90, 10);
    expect(separationDeg(0, 90, 123, 90)).toBeCloseTo(0, 10);
    expect(separationDeg(0, 0, 180, 0)).toBeCloseTo(180, 6);
    expect(separationDeg(10, 20, 10, 20)).toBeLessThan(1e-9);
  });

  it("places the north celestial pole at altitude = latitude, due north (J2000 → horizontal)", () => {
    const date = new Date("2027-03-20T22:00:00Z");
    const fromLondon = horizontalFromJ2000(37.9545, 89.2641, date, LONDON); // Polaris (J2000)
    expect(fromLondon.altitude).toBeGreaterThan(50.8);
    expect(fromLondon.altitude).toBeLessThan(52.4);
    expect(Math.min(fromLondon.azimuth, 360 - fromLondon.azimuth)).toBeLessThan(2.5);

    // The J2000 pole differs from the pole of date by precession (~0.35° by 2027), so allow 0.5°.
    const exactPole = horizontalFromJ2000(0, 90, date, LONDON);
    expect(Math.abs(exactPole.altitude - LONDON.latitude)).toBeLessThan(0.5);
    expect(Math.min(exactPole.azimuth, 360 - exactPole.azimuth)).toBeLessThan(0.5);

    // From the southern hemisphere the south celestial pole (dec −90°) is due south at altitude = −latitude.
    const sydneyPole = horizontalFromJ2000(0, -90, date, SYDNEY);
    expect(Math.abs(sydneyPole.altitude + SYDNEY.latitude)).toBeLessThan(0.5);
    expect(Math.abs(sydneyPole.azimuth - 180)).toBeLessThan(0.5);
    // The north celestial pole never rises there.
    expect(horizontalFromJ2000(0, 90, date, SYDNEY).altitude).toBeLessThan(-33);
  });

  it("agrees with Astronomy Engine Horizon() for a solar body's horizontal coordinates", () => {
    const date = new Date("2027-05-01T03:00:00Z");
    const h = bodyHorizontal("Jupiter", date, SYDNEY);
    const obs = getSolarObservation("Jupiter", date, SYDNEY);
    expect(h.horizontal.altitude).toBeCloseTo(obs.horizontal.altitude, 9);
    expect(h.horizontal.azimuth).toBeCloseTo(obs.horizontal.azimuth, 9);
  });
});

type FixtureRow = {
  site: string;
  lat: number;
  lon: number;
  timeUtc: string;
  body: string;
  raDeg: number;
  decDeg: number;
  azDeg: number;
  altDeg: number;
};

describe("JPL Horizons fixtures (airless apparent positions)", () => {
  const rows = (horizons as { rows: FixtureRow[] }).rows;

  it("contains 66 reference rows across sites, bodies and dates", () => {
    expect(rows.length).toBe(66);
    expect(new Set(rows.map((r) => r.site)).size).toBeGreaterThanOrEqual(2);
    // The fixture set covers the Sun, the Moon and planets (at least six distinct bodies).
    expect(new Set(rows.map((r) => r.body)).size).toBeGreaterThanOrEqual(6);
  });

  it("matches apparent azimuth and altitude within 0.05° (no refraction applied)", () => {
    let maxAlt = 0;
    let maxAz = 0;
    let worst = "";
    for (const row of rows) {
      const body = (row.body.charAt(0).toUpperCase() + row.body.slice(1)) as SolarBodyName;
      const date = new Date(row.timeUtc);
      const point = { latitude: row.lat, longitude: row.lon };
      const obs = getSolarObservation(body, date, point);
      const dAlt = Math.abs(obs.horizontal.altitude - row.altDeg);
      // Compare azimuth on the circle (avoid a 0/360 wrap artefact).
      const dAz = Math.abs(normalizeDeg180(obs.horizontal.azimuth - row.azDeg)) * Math.cos((row.altDeg * Math.PI) / 180);
      if (dAlt > maxAlt) {
        maxAlt = dAlt;
        worst = `${row.site}/${row.body}@${row.timeUtc}`;
      }
      maxAz = Math.max(maxAz, dAz);
    }
    expect(maxAlt, `worst altitude error at ${worst}`).toBeLessThan(0.05);
    expect(maxAz).toBeLessThan(0.05);
  });

  it("matches topocentric apparent RA/Dec within 0.05°", () => {
    let maxRa = 0;
    let maxDec = 0;
    for (const row of rows) {
      const body = (row.body.charAt(0).toUpperCase() + row.body.slice(1)) as SolarBodyName;
      const obs = getSolarObservation(body, new Date(row.timeUtc), { latitude: row.lat, longitude: row.lon });
      const dRa = Math.abs(normalizeDeg180(obs.raHours * 15 - row.raDeg)) * Math.cos((row.decDeg * Math.PI) / 180);
      const dDec = Math.abs(obs.decDeg - row.decDeg);
      maxRa = Math.max(maxRa, dRa);
      maxDec = Math.max(maxDec, dDec);
    }
    expect(maxRa).toBeLessThan(0.05);
    expect(maxDec).toBeLessThan(0.05);
  });

  it("reports all nine Solar System bodies with magnitudes and distances", () => {
    const all = getAllSolarObservations(new Date("2027-01-15T22:00:00Z"), LONDON);
    expect(all.map((o) => o.body)).toEqual([
      "Sun",
      "Moon",
      "Mercury",
      "Venus",
      "Mars",
      "Jupiter",
      "Saturn",
      "Uranus",
      "Neptune",
    ]);
    for (const obs of all) {
      expect(Number.isFinite(obs.horizontal.altitude)).toBe(true);
      expect(obs.horizontal.azimuth).toBeGreaterThanOrEqual(0);
      expect(obs.horizontal.azimuth).toBeLessThan(360);
      expect(obs.magnitude).not.toBeNull();
      expect(obs.distanceAu).toBeGreaterThan(0);
    }
    const jupiter = all.find((o) => o.body === "Jupiter")!;
    expect(jupiter.distanceAu!).toBeGreaterThan(3.9);
    expect(jupiter.distanceAu!).toBeLessThan(6.5);
  });
});

describe("Moon phase", () => {
  it("recognises the eight phase names and their 45° sectors", () => {
    expect(moonPhaseName(0)).toBe("New Moon");
    expect(moonPhaseName(22.4)).toBe("New Moon");
    expect(moonPhaseName(22.6)).toBe("Waxing Crescent");
    expect(moonPhaseName(90)).toBe("First Quarter");
    expect(moonPhaseName(140)).toBe("Waxing Gibbous");
    expect(moonPhaseName(180)).toBe("Full Moon");
    expect(moonPhaseName(225)).toBe("Waning Gibbous");
    expect(moonPhaseName(270)).toBe("Last Quarter");
    expect(moonPhaseName(315)).toBe("Waning Crescent");
    expect(moonPhaseName(337.4)).toBe("Waning Crescent");
    expect(moonPhaseName(337.6)).toBe("New Moon");
    expect(moonPhaseName(360)).toBe("New Moon");
    expect(moonPhaseName(-10)).toBe("New Moon"); // 350° is within 22.5° of new moon
  });

  it("reports ~100% illumination at a computed full moon and ~0% at new moon", () => {
    const full = SearchMoonPhase(180, new Date("2027-01-01T00:00:00Z"), 40);
    expect(full).not.toBeNull();
    const atFull = getMoonInfo(full!.date, LONDON);
    expect(atFull.phaseName).toBe("Full Moon");
    expect(atFull.illumination).toBeGreaterThan(0.995);
    expect(atFull.illuminationPercent).toBeGreaterThanOrEqual(99);
    expect(atFull.distanceKm).toBeGreaterThan(350_000);
    expect(atFull.distanceKm).toBeLessThan(410_000);
    expect(atFull.horizontal.altitude).toBeGreaterThanOrEqual(-90);
    expect(atFull.horizontal.altitude).toBeLessThanOrEqual(90);

    const firstQuarter = SearchMoonPhase(90, new Date("2027-01-01T00:00:00Z"), 40);
    expect(firstQuarter).not.toBeNull();
    expect(moonPhaseAngle(firstQuarter!.date)).toBeCloseTo(90, 0);
    const atQuarter = getMoonInfo(firstQuarter!.date, LONDON);
    expect(atQuarter.phaseName).toBe("First Quarter");
    expect(atQuarter.illumination).toBeGreaterThan(0.45);
    expect(atQuarter.illumination).toBeLessThan(0.55);

    const nextNew = SearchMoonPhase(360, new Date("2027-01-01T00:00:00Z"), 40);
    expect(nextNew).not.toBeNull();
    const atNew = getMoonInfo(nextNew!.date, LONDON);
    expect(atNew.illumination).toBeLessThan(0.005);
    expect(["New Moon", "Waning Crescent", "Waxing Crescent"]).toContain(atNew.phaseName);
  });
});

describe("practical visibility classifier", () => {
  const base: VisibilityInput = {
    kind: "star",
    altitudeDeg: 45,
    sunAltitudeDeg: -25,
    magnitude: 1.4,
    bortle: 5,
    moonIllumination: 0.1,
    moonAltitudeDeg: -20,
  };
  const run = (patch: Partial<VisibilityInput>) => classifyPracticalVisibility({ ...base, ...patch });

  it("never classifies a black hole as visually observable — even high in a dark sky", () => {
    const v = run({ kind: "black-hole", magnitude: null, altitudeDeg: 60, bortle: 1, sunAltitudeDeg: -40 });
    expect(v.status).toBe("not_visually_observable");
    expect(v.limitingMagnitude).toBeNull();
    expect(v.provenance).toMatch(/not an optical visibility estimate/i);
    const below = run({ kind: "black-hole", magnitude: null, altitudeDeg: -10 });
    expect(below.status).toBe("not_visually_observable");
  });

  it("treats the Sun separately: below horizon vs unsafe daylight", () => {
    expect(run({ kind: "sun", magnitude: null, altitudeDeg: -12 }).status).toBe("below_horizon");
    const up = run({ kind: "sun", magnitude: null, altitudeDeg: 20, sunAltitudeDeg: 20 });
    expect(up.status).toBe("daylight");
    expect(up.summary).toMatch(/Never look at the Sun/i);
    expect(up.reasons.join(" ")).toMatch(/ISO 12312-2/);
  });

  it("reports below-horizon objects first", () => {
    const v = run({ altitudeDeg: -0.5 });
    expect(v.status).toBe("below_horizon");
    expect(v.limitingMagnitude).toBeNull();
  });

  it("treats civil/nautical twilight and daylight (Sun above −6°) as too bright", () => {
    expect(run({ sunAltitudeDeg: -2 }).status).toBe("daylight");
    expect(run({ sunAltitudeDeg: 10 }).status).toBe("daylight");
    expect(run({ sunAltitudeDeg: -7, magnitude: 0.5 }).status).toBe("naked_eye_likely");
    // Even an easy star is hidden in daylight; the Moon gets its own summary.
    expect(run({ kind: "moon", magnitude: -12, sunAltitudeDeg: -3 }).summary).toMatch(/Moon is often visible by day/i);
  });

  it("uses the Bortle → NELM table and thresholds for point sources", () => {
    // Bortle 8 → NELM 4.3, point source: naked ≤ 4.3, aided ≤ 8.8.
    expect(run({ bortle: 8, magnitude: 1.5 }).status).toBe("naked_eye_likely");
    expect(run({ bortle: 8, magnitude: 5.0 }).status).toBe("aided_likely");
    expect(run({ bortle: 8, magnitude: 10.0 }).status).toBe("not_practical");
    // Bortle 1 → NELM 7.8: a mag 6.2 star is naked-eye at a truly dark site.
    expect(run({ bortle: 1, magnitude: 6.2 }).status).toBe("naked_eye_likely");
    expect(run({ bortle: 1, magnitude: 6.2 }).limitingMagnitude).toBe(7.8);
    // Boundary: exactly at the limit counts as visible.
    expect(run({ bortle: 9, magnitude: 4.0 }).status).toBe("naked_eye_likely");
    expect(run({ bortle: 9, magnitude: 4.01 }).status).toBe("aided_likely");
  });

  it("labels the assumed dark-sky limit when no Bortle estimate exists", () => {
    const v = run({ bortle: null, magnitude: 6.0 });
    expect(v.status).toBe("naked_eye_likely");
    expect(v.limitingMagnitude).toBe(6.5);
    expect(v.provenance).toMatch(/No Bortle estimate/i);
    expect(v.provenance).toMatch(/6\.5/);
  });

  it("applies the moonlight penalty only when the Moon is up", () => {
    const bortle5 = { bortle: 5, magnitude: 5.0 } as const;
    // Bortle 5 → 5.8. Full moon up → −1.2 → 4.6 → mag 5.0 needs optics.
    const moonUp = run({ ...bortle5, moonIllumination: 1, moonAltitudeDeg: 35 });
    expect(moonUp.limitingMagnitude).toBe(4.6);
    expect(moonUp.status).toBe("aided_likely");
    expect(moonUp.reasons.join(" ")).toMatch(/Moonlight \(100% illuminated/i);
    // Same phase but Moon below horizon → no penalty.
    const moonDown = run({ ...bortle5, moonIllumination: 1, moonAltitudeDeg: -5 });
    expect(moonDown.limitingMagnitude).toBe(5.8);
    expect(moonDown.status).toBe("naked_eye_likely");
    expect(moonDown.reasons.join(" ")).not.toMatch(/Moonlight/);
    // Small crescent: penalty rounds to 0.2 below-2? 15% → 0.18 → round1 = 0.2 (still reported).
    const crescent = run({ ...bortle5, moonIllumination: 0.1, moonAltitudeDeg: 20 });
    expect(crescent.limitingMagnitude).toBe(5.7); // 1.2 × 0.1 = 0.12 → 0.1
  });

  it("gives extended deep-sky objects an extra margin", () => {
    // Andromeda (mag 3.4, galaxy): Bortle 5 → naked limit 5.8 − 2.0 = 3.8 → naked-eye.
    expect(run({ kind: "galaxy", magnitude: 3.4, bortle: 5 }).status).toBe("naked_eye_likely");
    // Bortle 7 → naked limit 2.8; aided limit 6.3 → optics needed.
    const city = run({ kind: "galaxy", magnitude: 3.4, bortle: 7 });
    expect(city.status).toBe("aided_likely");
    expect(city.limitingMagnitude).toBe(4.8);
    // Orion Nebula (mag 4.0, nebula, Bortle 5): 4.0 > 3.8 → optics likely.
    expect(run({ kind: "nebula", magnitude: 4.0, bortle: 5 }).status).toBe("aided_likely");
    // Too faint even for small optics under a bright sky.
    expect(run({ kind: "galaxy", magnitude: 9.5, bortle: 8 }).status).toBe("not_practical");
  });

  it("gives star clusters a 0.5 mag margin and +4.0 aided gain", () => {
    // Bortle 4 → 6.3 − 0.5 = 5.8 naked limit; mag 5.9 → aided.
    const v = run({ kind: "cluster", magnitude: 5.9, bortle: 4 });
    expect(v.status).toBe("aided_likely");
    expect(v.limitingMagnitude).toBe(6.3);
    // Mag 5.4 → naked-eye.
    expect(run({ kind: "cluster", magnitude: 5.4, bortle: 4 }).status).toBe("naked_eye_likely");
    // Aided limit is 5.8 + 4.0 = 9.8.
    expect(run({ kind: "cluster", magnitude: 9.7, bortle: 4 }).status).toBe("aided_likely");
    expect(run({ kind: "cluster", magnitude: 10.0, bortle: 4 }).status).toBe("not_practical");
  });

  it("handles constellations and missing magnitudes as insufficient data", () => {
    const c = run({ kind: "constellation", magnitude: null, sunAltitudeDeg: -20 });
    expect(c.status).toBe("insufficient_data");
    expect(c.label).toBe("Star pattern");
    expect(c.reasons.join(" ")).toMatch(/astronomical twilight has ended/);
    const m = run({ magnitude: null });
    expect(m.status).toBe("insufficient_data");
    expect(m.limitingMagnitude).toBeNull();
  });

  it("downgrades to not practical when cloud cover is forecast ≥ 70%, and notes 40–69%", () => {
    expect(run({ cloudCoverPct: 70 }).status).toBe("not_practical");
    expect(run({ cloudCoverPct: 95 }).summary).toMatch(/95%/);
    const cloudy = run({ cloudCoverPct: 45, magnitude: 1.4 });
    expect(cloudy.status).toBe("naked_eye_likely");
    expect(cloudy.reasons.join(" ")).toMatch(/cloud cover ≈ 45%/i);
  });

  it("keeps below-horizon / daylight precedence over cloud cover", () => {
    expect(run({ altitudeDeg: -5, cloudCoverPct: 90 }).status).toBe("below_horizon");
    expect(run({ sunAltitudeDeg: 0, cloudCoverPct: 90 }).status).toBe("daylight");
  });

  it("is independent of the sky renderer and always returns reasons + provenance", () => {
    const inputs: Partial<VisibilityInput>[] = [
      {},
      { kind: "galaxy", magnitude: 3.4 },
      { kind: "moon", magnitude: -12.7 },
      { kind: "sun", magnitude: -26.7, sunAltitudeDeg: 30, altitudeDeg: 30 },
      { kind: "black-hole", magnitude: null },
      { kind: "constellation", magnitude: null },
      { magnitude: null },
      { altitudeDeg: -1 },
    ];
    for (const patch of inputs) {
      const v = run(patch);
      expect(v.reasons.length).toBeGreaterThan(0);
      expect(v.provenance.length).toBeGreaterThan(0);
      expect(v.label.length).toBeGreaterThan(0);
      expect(v.summary.length).toBeGreaterThan(0);
    }
  });
});
