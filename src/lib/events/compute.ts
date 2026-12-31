import {
  Body,
  Constellation,
  GeoVector,
  NextGlobalSolarEclipse,
  NextLunarEclipse,
  SearchGlobalSolarEclipse,
  SearchLocalSolarEclipse,
  SearchLunarEclipse,
  SearchSunLongitude,
  Seasons,
  type AstroTime,
  type GlobalSolarEclipseInfo,
  type LocalSolarEclipseInfo,
  type LunarEclipseInfo,
} from "astronomy-engine";
import {
  geocentricJ2000RaDec,
  getSolarObservation,
  moonIlluminationAndAltitude,
  sunAltitude,
} from "@/lib/astronomy/bodies";
import {
  bodyHorizontal,
  compassDirection,
  horizontalFromJ2000,
  horizontalToVector3,
  normalizeDeg360,
  separationDeg,
  toObserver,
  vector3ToHorizontal,
} from "@/lib/astronomy/coordinates";
import { formatLocalDateTime, localParts } from "@/lib/astronomy/time";
import { isValidBortle } from "@/lib/astronomy/visibility";
import type { ObserverPoint, SolarBodyName } from "@/lib/astronomy/types";
import { METEOR_SHOWERS, type MeteorShower } from "./showers";
import type { EventVisibility, SkyEvent } from "./types";

export type EventLocation = {
  label: string;
  latitude: number;
  longitude: number;
  timezone: string;
  bortleEstimate?: number | null;
};

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function iso(ms: number): string {
  return new Date(Math.round(ms)).toISOString();
}

function localFull(ms: number, loc: EventLocation): string {
  return formatLocalDateTime(new Date(ms), loc.timezone);
}

function localHM(ms: number, loc: EventLocation): string {
  return localParts(new Date(ms), loc.timezone).timeLabel;
}

function locationName(loc: EventLocation): string {
  return loc.label || "your location";
}

function bortleSentence(loc: EventLocation): string {
  if (isValidBortle(loc.bortleEstimate)) {
    return `With your Bortle ${loc.bortleEstimate} sky estimate, light pollution is taken into account for faint targets.`;
  }
  return "No Bortle estimate is set for this location, so light pollution is not included in this assessment.";
}

function isoOrNull(ms: number | null): string | null {
  return ms == null ? null : iso(ms);
}

function localOrNull(ms: number | null, loc: EventLocation): string | null {
  return ms == null ? null : localFull(ms, loc);
}

/** Golden-section search for a minimum or maximum of f on [a, b] (in epoch milliseconds). */
export function goldenExtremum(
  f: (t: number) => number,
  a: number,
  b: number,
  mode: "min" | "max",
  iterations = 46,
): { t: number; value: number } {
  const sign = mode === "min" ? 1 : -1;
  const phi = (Math.sqrt(5) - 1) / 2;
  let lo = a;
  let hi = b;
  let c = hi - phi * (hi - lo);
  let d = lo + phi * (hi - lo);
  let fc = sign * f(c);
  let fd = sign * f(d);
  for (let i = 0; i < iterations; i++) {
    if (fc < fd) {
      hi = d;
      d = c;
      fd = fc;
      c = hi - phi * (hi - lo);
      fc = sign * f(c);
    } else {
      lo = c;
      c = d;
      fc = fd;
      d = lo + phi * (hi - lo);
      fd = sign * f(d);
    }
  }
  const t = (lo + hi) / 2;
  return { t, value: f(t) };
}

type Sample = {
  t: number;
  alt: number;
  az: number;
  sun: number;
  moonIllum: number;
  moonAlt: number;
};

/** Longest contiguous run of samples satisfying `predicate`, returned as [startIndex, endIndex]. */
function longestRun(samples: Sample[], predicate: (s: Sample) => boolean): [number, number] | null {
  let best: [number, number] | null = null;
  let runStart: number | null = null;
  for (let i = 0; i <= samples.length; i++) {
    const ok = i < samples.length && predicate(samples[i]);
    if (ok && runStart == null) runStart = i;
    if (!ok && runStart != null) {
      const run: [number, number] = [runStart, i - 1];
      if (!best || run[1] - run[0] > best[1] - best[0]) best = run;
      runStart = null;
    }
  }
  return best;
}

function maxBy(samples: Sample[], predicate: (s: Sample) => boolean): Sample | null {
  let best: Sample | null = null;
  for (const s of samples) {
    if (!predicate(s)) continue;
    if (!best || s.alt > best.alt) best = s;
  }
  return best;
}

// ---------------------------------------------------------------------------
// Meteor showers
// ---------------------------------------------------------------------------

function buildMeteorEvent(shower: MeteorShower, peakMs: number, loc: EventLocation): SkyEvent {
  const observer: ObserverPoint = { latitude: loc.latitude, longitude: loc.longitude };
  const samples: Sample[] = [];
  for (let t = peakMs - 18 * HOUR; t <= peakMs + 18 * HOUR; t += 15 * MINUTE) {
    const d = new Date(t);
    const rad = horizontalFromJ2000(shower.radiantRaDeg, shower.radiantDecDeg, d, observer);
    const moon = moonIlluminationAndAltitude(d, observer);
    samples.push({
      t,
      alt: rad.altitude,
      az: rad.azimuth,
      sun: sunAltitude(d, observer),
      moonIllum: moon.illumination,
      moonAlt: moon.altitudeDeg,
    });
  }

  const hasAstronomicalNight = samples.some((s) => s.sun <= -12);
  const hasTwilightDarkness = samples.some((s) => s.sun <= -6);
  const threshold = hasAstronomicalNight ? -12 : -6;
  const darkLabel = hasAstronomicalNight
    ? "astronomical night (Sun below −12°)"
    : "the darkest twilight window (Sun below −6°; no astronomical night at this time of year)";

  const best = maxBy(samples, (s) => s.sun <= threshold && s.alt > 0);
  const maxAlt = samples.reduce((m, s) => Math.max(m, s.alt), -90);
  const run = best ? longestRun(samples, (s) => s.sun <= threshold && s.alt > 0) : null;

  const year = new Date(peakMs).getUTCFullYear();
  const key = `meteor-${shower.id}-${year}`;
  const localPeak = localFull(peakMs, loc);
  const moonAtPeak = moonIlluminationAndAltitude(new Date(peakMs), observer);

  const details: { label: string; value: string }[] = [
    {
      label: "Radiant",
      value: `RA ${(shower.radiantRaDeg / 15).toFixed(1)}h · Dec ${shower.radiantDecDeg >= 0 ? "+" : ""}${shower.radiantDecDeg}° (${shower.radiantConstellation})`,
    },
    { label: "Ideal ZHR", value: `≈ ${shower.zhr} meteors/hour${shower.zhrNote ? " (variable)" : ""}` },
    { label: "Parent body", value: shower.parentBody },
    { label: "Active period", value: shower.activePeriod },
    { label: "Moon at peak", value: `${Math.round(moonAtPeak.illumination * 100)}% illuminated` },
    { label: "Peak computation", value: `Sun at ecliptic longitude ${shower.peakSolarLongitudeDeg}°` },
  ];

  const reasons: string[] = [];
  let visibility: EventVisibility;

  if (!hasTwilightDarkness) {
    reasons.push(`Peak instant: ${localPeak}.`);
    reasons.push(
      "The Sun stays above −6° during the whole peak window — midnight twilight or midnight sun prevents dark-sky observing.",
    );
    visibility = {
      status: "not_visible",
      label: `Not visible from ${locationName(loc)}`,
      summary: `Not visible from ${locationName(loc)}: the sky does not get dark enough around the peak.`,
      reasons,
      bestTimeUtc: null,
      bestTimeLocal: null,
      bestAzimuthDeg: null,
      bestDirection: null,
      maxAltitudeDeg: round1(maxAlt),
      windowStartUtc: null,
      windowEndUtc: null,
      windowStartLocal: null,
      windowEndLocal: null,
      sunAltitudeAtBestDeg: null,
      moonIlluminationPercent: Math.round(moonAtPeak.illumination * 100),
      moonAltitudeAtBestDeg: null,
      practicalNote: `The shower peaks at ${localPeak} local time, but ${locationName(loc)} has no dark window around it. ${bortleSentence(loc)}`,
    };
  } else if (!best) {
    reasons.push(`Peak instant: ${localPeak}.`);
    reasons.push(
      `The radiant (Dec ${shower.radiantDecDeg >= 0 ? "+" : ""}${shower.radiantDecDeg}°) never rises above the horizon from ${locationName(loc)}.`,
    );
    visibility = {
      status: "not_visible",
      label: `Not visible from ${locationName(loc)}`,
      summary: `Not visible from ${locationName(loc)}: the radiant stays below the horizon.`,
      reasons,
      bestTimeUtc: null,
      bestTimeLocal: null,
      bestAzimuthDeg: null,
      bestDirection: null,
      maxAltitudeDeg: round1(maxAlt),
      windowStartUtc: null,
      windowEndUtc: null,
      windowStartLocal: null,
      windowEndLocal: null,
      sunAltitudeAtBestDeg: null,
      moonIlluminationPercent: Math.round(moonAtPeak.illumination * 100),
      moonAltitudeAtBestDeg: null,
      practicalNote: `The radiant of the ${shower.name} never climbs above the horizon at this latitude. ${bortleSentence(loc)}`,
    };
  } else {
    const start = run ? samples[run[0]] : best;
    const end = run ? samples[run[1]] : best;
    const direction = compassDirection(best.az);
    const moonUp = best.moonAlt > 0;
    const moonInterference = moonUp ? best.moonIllum : 0;
    const lowRadiant = best.alt <= 5;
    const status = lowRadiant ? "partial" : "visible";
    reasons.push(
      `Peak instant: ${localPeak} (computed from the Sun reaching ecliptic longitude ${shower.peakSolarLongitudeDeg}°).`,
    );
    reasons.push(
      `Best moment: ${localFull(best.t, loc)} — radiant ${round1(best.alt)}° above the ${direction} horizon, Sun ${round1(best.sun)}° below the horizon.`,
    );
    reasons.push(
      `Dark window with the radiant up: ${localFull(start.t, loc)} → ${localFull(end.t, loc)} (${darkLabel}).`,
    );
    if (moonInterference >= 0.5) {
      reasons.push(
        `Moonlight interference: the Moon is ${Math.round(best.moonIllum * 100)}% illuminated and ${round1(best.moonAlt)}° above the horizon during the best window, washing out faint meteors.`,
      );
    } else if (!moonUp) {
      reasons.push("The Moon is below the horizon during the best window — no moonlight interference.");
    } else {
      reasons.push(
        `Moonlight is modest: the Moon is ${Math.round(best.moonIllum * 100)}% illuminated and ${round1(best.moonAlt)}° above the horizon.`,
      );
    }
    reasons.push(
      `ZHR is an ideal rate (radiant overhead, dark sky) — local rates are typically well below ${shower.zhr}/h.`,
    );
    const summary = lowRadiant
      ? `Only partly observable from ${locationName(loc)}: the radiant barely clears the horizon (max ${round1(best.alt)}°), so few meteors are expected.`
      : `Visible from ${locationName(loc)}: best around ${localHM(best.t, loc)} local time, with the radiant ${Math.round(best.alt)}° up in the ${direction}.`;
    const moonNote =
      moonInterference >= 0.5
        ? `Bright moonlight (${Math.round(best.moonIllum * 100)}%) will hide fainter meteors.`
        : !moonUp
          ? "The Moon is out of the way during the best window."
          : `The Moon is ${Math.round(best.moonIllum * 100)}% illuminated.`;
    visibility = {
      status,
      label: lowRadiant ? `Partly visible from ${locationName(loc)}` : `Visible from ${locationName(loc)}`,
      summary,
      reasons,
      bestTimeUtc: iso(best.t),
      bestTimeLocal: localFull(best.t, loc),
      bestAzimuthDeg: round1(best.az),
      bestDirection: direction,
      maxAltitudeDeg: round1(best.alt),
      windowStartUtc: iso(start.t),
      windowEndUtc: iso(end.t),
      windowStartLocal: localFull(start.t, loc),
      windowEndLocal: localFull(end.t, loc),
      sunAltitudeAtBestDeg: round1(best.sun),
      moonIlluminationPercent: Math.round(best.moonIllum * 100),
      moonAltitudeAtBestDeg: round1(best.moonAlt),
      practicalNote: `Ideal ZHR is about ${shower.zhr}/h with the radiant overhead and a dark sky; expect far fewer from ${locationName(loc)}. ${moonNote} ${bortleSentence(loc)} Allow 30–45 minutes for dark adaptation and look well away from the radiant — meteors appear across a wide part of the sky.`,
    };
  }

  return {
    key,
    category: "meteor-shower",
    title: `${shower.name} meteor shower`,
    subtitle: `Peak ${shower.peakHint} · ideal ZHR ≈ ${shower.zhr}/h`,
    description: `${shower.description} Activity is usually greatest around the computed peak, when the Sun reaches ecliptic longitude ${shower.peakSolarLongitudeDeg}°; the shower is active from roughly ${shower.activePeriod}, and the actual peak can vary by several hours from year to year.`,
    peakUtc: iso(peakMs),
    peakIsApprox: true,
    activityStartUtc: iso(peakMs - 18 * HOUR),
    activityEndUtc: iso(peakMs + 18 * HOUR),
    source: {
      label: "Curated (IMO) + computed",
      confidence: "medium",
      note: "Shower parameters (radiant, peak solar longitude, ZHR, parent body) follow the International Meteor Organization working list. The peak instant is computed from solar longitude, so the exact hour is approximate; local sky geometry is calculated with Astronomy Engine.",
    },
    equipment: shower.equipment,
    safetyNote: null,
    details,
    visibility,
  };
}

// ---------------------------------------------------------------------------
// Conjunctions & oppositions
// ---------------------------------------------------------------------------

const CONJUNCTION_PLANETS: { name: "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn"; body: Body; slug: string }[] = [
  { name: "Mercury", body: Body.Mercury, slug: "mercury" },
  { name: "Venus", body: Body.Venus, slug: "venus" },
  { name: "Mars", body: Body.Mars, slug: "mars" },
  { name: "Jupiter", body: Body.Jupiter, slug: "jupiter" },
  { name: "Saturn", body: Body.Saturn, slug: "saturn" },
];

const OUTER_PLANETS: {
  name: "Mars" | "Jupiter" | "Saturn" | "Uranus" | "Neptune";
  body: Body;
  slug: string;
  nakedEye: boolean;
}[] = [
  { name: "Mars", body: Body.Mars, slug: "mars", nakedEye: true },
  { name: "Jupiter", body: Body.Jupiter, slug: "jupiter", nakedEye: true },
  { name: "Saturn", body: Body.Saturn, slug: "saturn", nakedEye: true },
  { name: "Uranus", body: Body.Uranus, slug: "uranus", nakedEye: false },
  { name: "Neptune", body: Body.Neptune, slug: "neptune", nakedEye: false },
];

const PLANET_BODY_BY_NAME = {
  Mercury: Body.Mercury,
  Venus: Body.Venus,
  Mars: Body.Mars,
  Jupiter: Body.Jupiter,
  Saturn: Body.Saturn,
} as const;

type PlanetName = keyof typeof PLANET_BODY_BY_NAME;
/** Any planet (all are valid inputs to bodyHorizontal), including the outer planets. */
type VisibilityPlanetName = Exclude<SolarBodyName, "Sun" | "Moon">;

/**
 * Visibility of one or two planets around an event instant. Both planets count as observable only
 * when each is above the horizon and the Sun is at or below −6°.
 */
function planetVisibility(
  names: VisibilityPlanetName[],
  peakMs: number,
  loc: EventLocation,
  extraReasons: string[],
  practicalBuilder: (best: Sample, allBest: boolean) => string,
): EventVisibility {
  const observer: ObserverPoint = { latitude: loc.latitude, longitude: loc.longitude };
  const samples: Sample[] = [];
  const sampleAt = (t: number): Sample => {
    const d = new Date(t);
    const horizontals = names.map((name) => bodyHorizontal(name, d, observer).horizontal);
    // Average the target directions on the unit sphere so the combined altitude is meaningful.
    let x = 0;
    let y = 0;
    let z = 0;
    let minAlt = Infinity;
    for (const h of horizontals) {
      const v = horizontalToVector3(h.altitude, h.azimuth);
      x += v.x;
      y += v.y;
      z += v.z;
      minAlt = Math.min(minAlt, h.altitude);
    }
    const combined = vector3ToHorizontal({ x, y, z });
    const moon = moonIlluminationAndAltitude(d, observer);
    return {
      t,
      // For two planets use the lower altitude so both must be up; directions use the combined vector.
      alt: Math.min(combined.altitude, minAlt),
      az: combined.azimuth,
      sun: sunAltitude(d, observer),
      moonIllum: moon.illumination,
      moonAlt: moon.altitudeDeg,
    };
  };
  for (let t = peakMs - 10 * HOUR; t <= peakMs + 10 * HOUR; t += 10 * MINUTE) {
    samples.push(sampleAt(t));
  }
  const bestDark = maxBy(samples, (s) => s.sun <= -6 && s.alt > 0);
  const bestAny = maxBy(samples, (s) => s.alt > 0);
  const best = bestDark ?? bestAny;
  const run = longestRun(samples, (s) => s.alt > 0);
  const maxAlt = samples.reduce((m, s) => Math.max(m, s.alt), -90);

  if (!best) {
    const reasons = [
      ...extraReasons,
      `The target never rises above the horizon from ${locationName(loc)} during ±10 hours around the event.`,
    ];
    return {
      status: "not_visible",
      label: `Not visible from ${locationName(loc)}`,
      summary: `Not visible from ${locationName(loc)}: below the horizon during the event.`,
      reasons,
      bestTimeUtc: null,
      bestTimeLocal: null,
      bestAzimuthDeg: null,
      bestDirection: null,
      maxAltitudeDeg: round1(maxAlt),
      windowStartUtc: null,
      windowEndUtc: null,
      windowStartLocal: null,
      windowEndLocal: null,
      sunAltitudeAtBestDeg: null,
      moonIlluminationPercent: null,
      moonAltitudeAtBestDeg: null,
      practicalNote: `The event happens while the target is below the horizon at this location. ${bortleSentence(loc)}`,
    };
  }

  const direction = compassDirection(best.az);
  const status = bestDark ? "visible" : "partial";
  const reasons = [...extraReasons];
  if (bestDark) {
    reasons.push(
      `Best viewing: ${localFull(best.t, loc)} — target altitude ${round1(best.alt)}° in the ${direction}, Sun ${round1(best.sun)}° below the horizon.`,
    );
  } else {
    reasons.push(
      `The target is above the horizon around ${localFull(best.t, loc)} (altitude ${round1(best.alt)}° in the ${direction}), but the Sun is only ${round1(best.sun)}° below the horizon — twilight or daylight.`,
    );
  }
  if (run) {
    reasons.push(`Above the horizon: ${localFull(samples[run[0]].t, loc)} → ${localFull(samples[run[1]].t, loc)}.`);
  }
  if (bestDark) {
    reasons.push(
      best.moonAlt > 0 && best.moonIllum >= 0.6
        ? `The Moon is ${Math.round(best.moonIllum * 100)}% illuminated and above the horizon — little effect on bright planets, but it brightens the sky.`
        : "Lunar glare is not a significant factor for bright planets.",
    );
  }
  return {
    status,
    label:
      status === "visible"
        ? `Visible from ${locationName(loc)}`
        : `Above horizon, but twilight/daylight from ${locationName(loc)}`,
    summary:
      status === "visible"
        ? `Visible from ${locationName(loc)}: look ${direction} around ${localHM(best.t, loc)} local time, when the target is ${Math.round(best.alt)}° up.`
        : `Above the horizon from ${locationName(loc)} around ${localHM(best.t, loc)}, but the sky is too bright (Sun ${round1(best.sun)}°) for a good view.`,
    reasons,
    bestTimeUtc: iso(best.t),
    bestTimeLocal: localFull(best.t, loc),
    bestAzimuthDeg: round1(best.az),
    bestDirection: direction,
    maxAltitudeDeg: round1(Math.max(best.alt, maxAlt)),
    windowStartUtc: run ? iso(samples[run[0]].t) : null,
    windowEndUtc: run ? iso(samples[run[1]].t) : null,
    windowStartLocal: run ? localFull(samples[run[0]].t, loc) : null,
    windowEndLocal: run ? localFull(samples[run[1]].t, loc) : null,
    sunAltitudeAtBestDeg: round1(best.sun),
    moonIlluminationPercent: Math.round(best.moonIllum * 100),
    moonAltitudeAtBestDeg: round1(best.moonAlt),
    practicalNote: practicalBuilder(best, status === "visible"),
  };
}

function computeConjunctions(fromMs: number, toMs: number, loc: EventLocation): SkyEvent[] {
  const events: SkyEvent[] = [];
  const scanStart = fromMs - 3 * DAY;
  const scanEnd = toMs + 3 * DAY;
  const days = Math.ceil((scanEnd - scanStart) / DAY);

  // Cache daily geocentric J2000 positions for the participating bodies.
  const names: PlanetName[] = CONJUNCTION_PLANETS.map((p) => p.name);
  const positions = new Map<string, { raDeg: number; decDeg: number }[]>();
  for (const planet of CONJUNCTION_PLANETS) {
    const arr: { raDeg: number; decDeg: number }[] = [];
    for (let i = 0; i <= days; i++) {
      arr.push(geocentricJ2000RaDec(planet.body, new Date(scanStart + i * DAY)));
    }
    positions.set(planet.name, arr);
  }
  const sepAt = (a: PlanetName, b: PlanetName, t: number): number => {
    const pa = geocentricJ2000RaDec(PLANET_BODY_BY_NAME[a], new Date(t));
    const pb = geocentricJ2000RaDec(PLANET_BODY_BY_NAME[b], new Date(t));
    return separationDeg(pa.raDeg, pa.decDeg, pb.raDeg, pb.decDeg);
  };

  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      const a = names[i];
      const b = names[j];
      const arrA = positions.get(a)!;
      const arrB = positions.get(b)!;
      const seps = arrA.map((p, k) => separationDeg(p.raDeg, p.decDeg, arrB[k].raDeg, arrB[k].decDeg));
      for (let k = 1; k < days; k++) {
        if (!(seps[k] <= seps[k - 1] && seps[k] <= seps[k + 1] && seps[k] < 3.5)) continue;
        const refined = goldenExtremum(
          (t) => sepAt(a, b, t),
          scanStart + (k - 1) * DAY,
          scanStart + (k + 1) * DAY,
          "min",
        );
        if (refined.t < fromMs || refined.t > toMs) continue;
        if (refined.value > 3.0) continue;
        // Guard against duplicate keys/detections.
        const dateSlug = new Date(refined.t).toISOString().slice(0, 10);
        const key = `conjunction-${a.toLowerCase()}-${b.toLowerCase()}-${dateSlug}`;
        if (events.some((e) => e.key === key)) continue;

        const separation = round2(refined.value);
        const moonWidths = refined.value / 0.5181;
        const isTight = refined.value <= 1;
        const extraReasons = [
          `Closest separation: ${separation.toFixed(2)}° at ${localFull(refined.t, loc)} (about ${Math.max(0.5, Math.round(moonWidths * 10) / 10)}× the width of the full Moon).`,
        ];
        const visibility = planetVisibility([a, b], refined.t, loc, extraReasons, (best, dark) => {
          const dir = compassDirection(best.az);
          return dark
            ? `Look ${dir} around ${localHM(best.t, loc)} local time, when the pair is ${Math.round(best.alt)}° high. At ${separation.toFixed(1)}° apart, both planets fit together in the field of view of most binoculars — and possibly a low-power telescope eyepiece. ${bortleSentence(loc)}`
            : `The pair is above the horizon around ${localHM(best.t, loc)} local time, but the sky is bright. Very bright pairs (especially Venus with Jupiter or the crescent Moon nearby) can sometimes be spotted in twilight — never risk the Sun while searching. ${bortleSentence(loc)}`;
        });

        events.push({
          key,
          category: "conjunction",
          title: `${a}–${b} conjunction`,
          subtitle: `The two planets appear just ${separation.toFixed(1)}° apart${isTight ? " — a striking close pairing" : ""}`,
          description: `${a} and ${b} pass within ${separation.toFixed(2)}° of each other in Earth's sky — about ${Math.max(0.5, Math.round(moonWidths * 10) / 10)} times the apparent width of the full Moon. A conjunction is a line-of-sight alignment: the planets are still hundreds of millions of kilometres apart in space. Closest approach is at ${localFull(refined.t, loc)}; the pair stays close for several days around it.`,
          peakUtc: iso(refined.t),
          peakIsApprox: false,
          activityStartUtc: iso(refined.t - 10 * HOUR),
          activityEndUtc: iso(refined.t + 10 * HOUR),
          source: {
            label: "Computed — Astronomy Engine",
            confidence: "high",
            note: "Closest geocentric angular separation of the two planets, minimised across the search window with topocentric apparent positions for local sky geometry.",
          },
          equipment:
            "Naked eye; binoculars give memorable views of both planets in one field. A small telescope can show the brighter planet's disc or phase.",
          safetyNote: null,
          details: [
            { label: "Closest separation", value: `${separation.toFixed(2)}°` },
            { label: "Pair", value: `${a} and ${b}` },
            { label: "Closest approach", value: localFull(refined.t, loc) },
            {
              label: "Constellations",
              value: `${Constellation(geocentricJ2000RaDec(PLANET_BODY_BY_NAME[a], new Date(refined.t)).raDeg / 15, geocentricJ2000RaDec(PLANET_BODY_BY_NAME[a], new Date(refined.t)).decDeg).name} & ${Constellation(geocentricJ2000RaDec(PLANET_BODY_BY_NAME[b], new Date(refined.t)).raDeg / 15, geocentricJ2000RaDec(PLANET_BODY_BY_NAME[b], new Date(refined.t)).decDeg).name}`,
            },
          ],
          visibility,
        });
      }
    }
  }
  return events;
}

function computeOppositions(fromMs: number, toMs: number, loc: EventLocation): SkyEvent[] {
  const events: SkyEvent[] = [];
  const scanStart = fromMs - 3 * DAY;
  const scanEnd = toMs + 3 * DAY;
  const days = Math.ceil((scanEnd - scanStart) / DAY);

  const elongationAt = (body: Body, t: number): number => {
    const d = new Date(t);
    const p = GeoVector(body, d, true);
    const s = GeoVector(Body.Sun, d, true);
    const dot = p.x * s.x + p.y * s.y + p.z * s.z;
    const denom = Math.hypot(p.x, p.y, p.z) * Math.hypot(s.x, s.y, s.z);
    return (Math.acos(Math.max(-1, Math.min(1, dot / denom))) * 180) / Math.PI;
  };

  for (const planet of OUTER_PLANETS) {
    const elong: number[] = [];
    for (let i = 0; i <= days; i++) elong.push(elongationAt(planet.body, scanStart + i * DAY));
    for (let k = 1; k < days; k++) {
      if (!(elong[k] >= elong[k - 1] && elong[k] >= elong[k + 1] && elong[k] > 165)) continue;
      const refined = goldenExtremum(
        (t) => elongationAt(planet.body, t),
        scanStart + (k - 1) * DAY,
        scanStart + (k + 1) * DAY,
        "max",
      );
      if (refined.t < fromMs || refined.t > toMs) continue;
      if (refined.value < 170) continue;
      const dateSlug = new Date(refined.t).toISOString().slice(0, 10);
      const key = `opposition-${planet.slug}-${dateSlug}`;
      if (events.some((e) => e.key === key)) continue;

      const d = new Date(refined.t);
      const geo = geocentricJ2000RaDec(planet.body, d);
      const constellation = Constellation(geo.raDeg / 15, geo.decDeg).name;
      let magnitude: number | null = null;
      let distanceAu: number | null = null;
      try {
        const obs = getSolarObservation(planet.name, d, { latitude: loc.latitude, longitude: loc.longitude });
        magnitude = obs.magnitude;
        distanceAu = obs.distanceAu;
      } catch {
        // leave nulls
      }
      const extraReasons = [
        `Opposition instant: ${localFull(refined.t, loc)} — elongation from the Sun ${refined.value.toFixed(1)}°.`,
      ];
      const visibility = planetVisibility([planet.name], refined.t, loc, extraReasons, (best, dark) => {
        const dir = compassDirection(best.az);
        return dark
          ? `Around opposition the planet is up essentially all night, so it is well placed for many weeks either side of this date. From ${locationName(loc)} it is highest around local midnight — look ${dir}, about ${Math.round(best.alt)}° up, near ${localHM(best.t, loc)} local time. ${planet.nakedEye ? "No equipment is needed, though binoculars or a telescope reveal much more detail." : "This planet needs binoculars or a telescope; use a star chart or app to identify it."} ${bortleSentence(loc)}`
          : `At this location the planet is above the horizon around ${localHM(best.t, loc)} local time, but the sky is too bright then. Opposition is a date marker, not a one-hour event: the planet is also well placed on nearby nights when it is higher in a dark sky. ${bortleSentence(loc)}`;
      });

      events.push({
        key,
        category: "opposition",
        title: `${planet.name} at opposition`,
        subtitle: `${planet.name} is opposite the Sun — up all night and near its closest to Earth for the year`,
        description: `${planet.name} reaches opposition, lying opposite the Sun in Earth's sky. It rises around sunset, sets around sunrise and is above the horizon all night. Opposition also occurs close to the planet's closest approach to Earth for the year, so ${planet.name} appears at its largest and brightest around this date. The exact instant is a global marker — the planet looks essentially as good for several weeks around it.`,
        peakUtc: iso(refined.t),
        peakIsApprox: false,
        activityStartUtc: iso(refined.t - 10 * HOUR),
        activityEndUtc: iso(refined.t + 10 * HOUR),
        source: {
          label: "Computed — Astronomy Engine",
          confidence: "high",
          note: "Opposition is found by maximising the geocentric elongation of the planet from the Sun; it occurs when the planet–Earth–Sun angle is closest to 180°.",
        },
        equipment: planet.nakedEye
          ? "Naked eye; binoculars or a small telescope reveal the planet's disc and, for Saturn, its rings."
          : "Binoculars or a telescope and a finder chart — this planet is too faint for most people to see with the naked eye.",
        safetyNote: null,
        details: [
          { label: "Planet", value: planet.name },
          { label: "Max elongation", value: `${refined.value.toFixed(1)}° from the Sun` },
          { label: "Constellation", value: constellation },
          {
            label: "Distance at opposition",
            value:
              distanceAu != null
                ? `${distanceAu.toFixed(2)} AU (≈ ${(distanceAu * 149.6).toFixed(0)} million km)`
                : "Not available",
          },
          {
            label: "Apparent magnitude",
            value: magnitude != null ? `${magnitude.toFixed(1)} (computed)` : "Not available",
          },
        ],
        visibility,
      });
    }
  }
  return events;
}

// ---------------------------------------------------------------------------
// Lunar eclipses
// ---------------------------------------------------------------------------

const ECLIPSE_KIND_LABEL: Record<string, string> = {
  penumbral: "Penumbral",
  partial: "Partial",
  total: "Total",
};

function buildLunarEclipse(info: LunarEclipseInfo, loc: EventLocation): SkyEvent {
  const observer: ObserverPoint = { latitude: loc.latitude, longitude: loc.longitude };
  const peakMs = info.peak.date.getTime();
  const kind = String(info.kind) as "penumbral" | "partial" | "total";
  const kindLabel = `${ECLIPSE_KIND_LABEL[kind] ?? "Lunar"} lunar eclipse`;
  const startMs = peakMs - info.sd_penum * MINUTE;
  const endMs = peakMs + info.sd_penum * MINUTE;
  const totalStartMs = info.sd_total > 0 ? peakMs - info.sd_total * MINUTE : null;
  const totalEndMs = info.sd_total > 0 ? peakMs + info.sd_total * MINUTE : null;
  const partialStartMs = info.sd_partial > 0 ? peakMs - info.sd_partial * MINUTE : null;
  const partialEndMs = info.sd_partial > 0 ? peakMs + info.sd_partial * MINUTE : null;

  const samples: Sample[] = [];
  for (let t = startMs; t <= endMs; t += 5 * MINUTE) {
    const d = new Date(t);
    // Use the Moon's topocentric horizontal position.
    const moon = horizontalFromMoon(d, observer);
    const moonLight = moonIlluminationAndAltitude(d, observer);
    samples.push({
      t,
      alt: moon.altitude,
      az: moon.azimuth,
      sun: sunAltitude(d, observer),
      moonIllum: moonLight.illumination,
      moonAlt: moon.altitude,
    });
  }
  const peakSample: Sample = samples.reduce(
    (best, s) => (Math.abs(s.t - peakMs) < Math.abs(best.t - peakMs) ? s : best),
    samples[0],
  );
  const maxSample = samples.reduce((best, s) => (s.alt > best.alt ? s : best), samples[0]);
  const aboveSamples = samples.filter((s) => s.alt > 0);
  const anyAbove = aboveSamples.length > 0;
  const peakUp = peakSample.alt > 0;
  const totalityUp =
    totalStartMs != null && totalEndMs != null
      ? samples.some((s) => s.t >= totalStartMs && s.t <= totalEndMs && s.alt > 0)
      : peakUp;

  let status: EventVisibility["status"];
  let label: string;
  let summary: string;
  if (peakUp) {
    status = "visible";
    label = `Visible from ${locationName(loc)}`;
    summary = `Visible from ${locationName(loc)}: the Moon is ${Math.round(peakSample.alt)}° above the ${compassDirection(peakSample.az)} horizon at greatest eclipse (${localHM(peakMs, loc)} local time).`;
  } else if (anyAbove) {
    status = "partial";
    label = `Partly visible from ${locationName(loc)}`;
    summary =
      totalityUp && totalStartMs != null && totalEndMs != null && peakSample.alt <= 0
        ? `Partly visible from ${locationName(loc)}: the Moon is below the horizon at greatest eclipse, but part of the eclipse can be seen while the Moon is up.`
        : `Partly visible from ${locationName(loc)}: the Moon rises or sets during the eclipse, so only part of it can be seen.`;
  } else {
    status = "not_visible";
    label = `Not visible from ${locationName(loc)}`;
    summary = `Not visible from ${locationName(loc)}: the Moon stays below the horizon throughout the eclipse.`;
  }

  const best = status === "visible" ? peakSample : anyAbove ? maxSample : null;
  const windowStart = anyAbove ? aboveSamples[0].t : null;
  const windowEnd = anyAbove ? aboveSamples[aboveSamples.length - 1].t : null;
  const direction = best ? compassDirection(best.az) : null;

  const reasons: string[] = [
    `Greatest eclipse: ${localFull(peakMs, loc)} — Moon altitude ${round1(peakSample.alt)}°${peakSample.alt > 0 ? ` in the ${compassDirection(peakSample.az)}` : " (below the horizon)"}.`,
    `Local eclipse window: ${localFull(startMs, loc)} → ${localFull(endMs, loc)} (penumbral shading begins and ends).`,
  ];
  if (anyAbove) {
    reasons.push(
      `The Moon is above the horizon from ${localFull(windowStart!, loc)} to ${localFull(windowEnd!, loc)} during the eclipse.`,
    );
  }
  if (status === "partial") {
    reasons.push(
      "The Moon is below the horizon at greatest eclipse; only part of the event is visible from this location.",
    );
  }
  reasons.push("Unlike solar eclipses, lunar eclipses are completely safe to view with the naked eye.");

  const details: { label: string; value: string }[] = [
    { label: "Type", value: kindLabel },
    {
      label: "Umbral obscuration",
      value:
        kind === "penumbral"
          ? "0% — penumbral only"
          : `${Math.round(info.obscuration * 100)}% of the Moon's disc area at peak`,
    },
    { label: "Penumbral phase begins", value: localFull(startMs, loc) },
  ];
  if (partialStartMs != null && partialEndMs != null) {
    details.push({
      label: "Partial umbral phase",
      value: `${localFull(partialStartMs, loc)} → ${localFull(partialEndMs, loc)}`,
    });
  }
  if (totalStartMs != null && totalEndMs != null) {
    details.push({ label: "Total phase", value: `${localFull(totalStartMs, loc)} → ${localFull(totalEndMs, loc)}` });
  }
  details.push({ label: "Greatest eclipse", value: localFull(peakMs, loc) });
  details.push({ label: "Penumbral phase ends", value: localFull(endMs, loc) });

  const description =
    kind === "total"
      ? "The Moon passes completely into the dark central part of Earth's shadow (the umbra) and can turn a coppery red for a while — the colour comes from sunlight filtered and bent through Earth's atmosphere. The brightness and hue of totality vary with global dust and volcanic activity. A lunar eclipse is visible from every place where the Moon is above the horizon while it happens."
      : kind === "partial"
        ? "Part of the Moon passes into Earth's dark umbra, so a curved 'bite' of shadow crosses the lunar disc at greatest eclipse. The uneclipsed part stays bright, making the shadow edge easy to see with the naked eye."
        : "The Moon passes only through Earth's faint outer shadow (the penumbra), so at most a subtle dimming of part of the lunar disc occurs. Penumbral eclipses are often hard to notice without photography or careful comparison.";

  const practicalNote =
    kind === "total"
      ? `No equipment is needed and the view is completely safe. Binoculars show the colour and Earth's shadow more clearly; totality can last from a few minutes to over an hour. Light pollution has little effect on a bright Moon, though a dark site shows the red colour best.`
      : kind === "partial"
        ? "No equipment is needed and the view is completely safe. Watch the curved shadow creep across the Moon over an hour or so; binoculars make the shadow edge and surface detail easier to see."
        : "No equipment is needed and the view is completely safe, but the dimming is subtle — binoculars or photographs taken at intervals help confirm it.";

  return {
    key: `lunar-eclipse-${new Date(peakMs).toISOString().slice(0, 10)}`,
    category: "lunar-eclipse",
    title: kindLabel,
    subtitle:
      kind === "penumbral"
        ? "A subtle penumbral dimming — easy to miss with the naked eye"
        : kind === "partial"
          ? "Earth's umbra takes a curved bite out of the Moon"
          : "The Moon passes through Earth's umbra and may turn coppery red",
    description,
    peakUtc: iso(peakMs),
    peakIsApprox: false,
    activityStartUtc: iso(startMs),
    activityEndUtc: iso(endMs),
    source: {
      label: "Computed — Astronomy Engine",
      confidence: "high",
      note: "Eclipse type, greatest-eclipse instant, obscuration and phase durations are computed by Astronomy Engine. Local visibility comes from the Moon's calculated altitude at your coordinates; contact times can differ by a minute or two between models.",
    },
    equipment:
      "Naked eye (completely safe); binoculars or a small telescope show Earth's shadow and surface detail more clearly.",
    safetyNote: "Completely safe to view without filters — unlike a solar eclipse.",
    details,
    visibility: {
      status,
      label,
      summary,
      reasons,
      bestTimeUtc: best ? iso(best.t) : null,
      bestTimeLocal: best ? localFull(best.t, loc) : null,
      bestAzimuthDeg: best ? round1(best.az) : null,
      bestDirection: direction,
      maxAltitudeDeg: round1(maxSample.alt),
      windowStartUtc: isoOrNull(windowStart),
      windowEndUtc: isoOrNull(windowEnd),
      windowStartLocal: localOrNull(windowStart, loc),
      windowEndLocal: localOrNull(windowEnd, loc),
      sunAltitudeAtBestDeg: best ? round1(best.sun) : null,
      moonIlluminationPercent: null,
      moonAltitudeAtBestDeg: best ? round1(best.alt) : null,
      practicalNote,
    },
  };
}

function horizontalFromMoon(date: Date, observer: ObserverPoint): { altitude: number; azimuth: number } {
  const obs = getSolarObservation("Moon", date, observer);
  return { altitude: obs.horizontal.altitude, azimuth: obs.horizontal.azimuth };
}

// ---------------------------------------------------------------------------
// Solar eclipses (global list + local circumstances)
// ---------------------------------------------------------------------------

function formatGeo(lat: number | undefined, lon: number | undefined): string {
  if (lat == null || lon == null) return "Not available";
  const ns = lat >= 0 ? "N" : "S";
  const ew = lon >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(1)}°${ns}, ${Math.abs(lon).toFixed(1)}°${ew}`;
}

function buildSolarEclipse(
  global: GlobalSolarEclipseInfo,
  local: LocalSolarEclipseInfo | null,
  loc: EventLocation,
): SkyEvent {
  const observer: ObserverPoint = { latitude: loc.latitude, longitude: loc.longitude };
  const globalPeakMs = global.peak.date.getTime();
  const globalKind = String(global.kind) as "partial" | "annular" | "total";

  // Local circumstances are only relevant if the local peak belongs to this global eclipse.
  const localMatches = local != null && Math.abs(local.peak.time.date.getTime() - globalPeakMs) < 0.75 * DAY;
  const info = localMatches ? local : null;
  const localKind = info ? (String(info.kind) as "partial" | "annular" | "total") : null;

  const partialBegin = info?.partial_begin ?? null;
  const partialEnd = info?.partial_end ?? null;
  const peakEv = info?.peak ?? null;
  const totalBegin = info?.total_begin ?? null;
  const totalEnd = info?.total_end ?? null;

  const peakUp = info != null && peakEv != null && peakEv.altitude > 0;
  const beginUp = info != null && partialBegin != null && partialBegin.altitude > 0;
  const endUp = info != null && partialEnd != null && partialEnd.altitude > 0;
  const anyLocalUp = peakUp || beginUp || endUp;

  let status: EventVisibility["status"];
  let label: string;
  let summary: string;
  const reasons: string[] = [];

  if (!info || !anyLocalUp) {
    status = "not_visible";
    label = `Not visible from ${locationName(loc)}`;
    summary = `Not visible from ${locationName(loc)}: the Moon's shadow does not reach your location (or the Sun is below the horizon during the eclipse).`;
    reasons.push(
      `The eclipse is not visible from ${locationName(loc)}; greatest eclipse occurs at ${localFull(globalPeakMs, loc)} near ${formatGeo(global.latitude, global.longitude)}.`,
    );
    if (info && !anyLocalUp) {
      reasons.push("The eclipse geometry reaches this location, but the Sun is below the horizon throughout.");
    }
  } else {
    const localPeakMs = peakEv!.time.date.getTime();
    const beginMs = partialBegin!.time.date.getTime();
    const endMs = partialEnd!.time.date.getTime();
    if (peakUp) {
      status = "visible";
      label = `Visible from ${locationName(loc)}`;
      const kindText = localKind === "total" ? "Total" : localKind === "annular" ? "Annular" : "Partial";
      summary = `Visible from ${locationName(loc)}: a ${kindText.toLowerCase()} solar eclipse, with ${Math.round(info.obscuration * 100)}% of the Sun's disc area covered at maximum (${localHM(localPeakMs, loc)} local time).`;
    } else {
      status = "partial";
      label = `Partly visible from ${locationName(loc)}`;
      summary = beginUp
        ? `Partly visible from ${locationName(loc)}: the eclipse begins before sunset, but the Sun sets before maximum eclipse.`
        : `Partly visible from ${locationName(loc)}: the Sun rises after maximum eclipse, so only the closing partial phase is visible.`;
    }
    const sunAtPeak = bodyHorizontal("Sun", new Date(localPeakMs), observer).horizontal;
    reasons.push(
      `Local maximum eclipse: ${localFull(localPeakMs, loc)} — Sun altitude ${round1(peakEv!.altitude)}°${peakEv!.altitude > 0 ? ` in the ${compassDirection(sunAtPeak.azimuth)}` : " (below the horizon)"}, ${Math.round(info.obscuration * 100)}% of the Sun's disc area obscured.`,
    );
    reasons.push(
      `Partial phase at your location: begins ${localFull(beginMs, loc)} (Sun ${round1(partialBegin!.altitude)}°), ends ${localFull(endMs, loc)} (Sun ${round1(partialEnd!.altitude)}°).`,
    );
    if (totalBegin && totalEnd) {
      reasons.push(
        `${localKind === "total" ? "Totality" : "Annularity"}: ${localFull(totalBegin.time.date.getTime(), loc)} → ${localFull(totalEnd.time.date.getTime(), loc)}.`,
      );
    }
    reasons.push(
      `Global greatest eclipse: ${new Date(globalPeakMs).toISOString().replace("T", " ").slice(0, 16)} UTC near ${formatGeo(global.latitude, global.longitude)}.`,
    );
    reasons.push(
      "Never look at the Sun without certified solar filters during the partial phases; filters may only be removed during a total eclipse's brief totality.",
    );
  }

  // Choose the best observed moment for sun/moon metadata.
  let bestTime: Date | null = null;
  if (info && peakUp && peakEv) bestTime = peakEv.time.date;
  else if (info && beginUp && partialBegin) bestTime = partialBegin.time.date;
  else if (info && endUp && partialEnd) bestTime = partialEnd.time.date;
  let sunAltAtBest: number | null = null;
  let moonInfo: { illumination: number; altitudeDeg: number } | null = null;
  let azAtBest: number | null = null;
  if (bestTime) {
    const sunObs = bodyHorizontal("Sun", bestTime, observer).horizontal;
    sunAltAtBest = round1(sunObs.altitude);
    azAtBest = round1(sunObs.azimuth);
    moonInfo = moonIlluminationAndAltitude(bestTime, observer);
  }

  const windowStart = info && beginUp && partialBegin ? partialBegin.time.date.getTime() : null;
  const windowEnd = info && endUp && partialEnd ? partialEnd.time.date.getTime() : null;

  const titleKind = localKind && anyLocalUp ? localKind : globalKind;
  const title = `${titleKind.charAt(0).toUpperCase()}${titleKind.slice(1)} solar eclipse`;
  const dateSlug = new Date(globalPeakMs).toISOString().slice(0, 10);

  const details: { label: string; value: string }[] = [];
  if (info) {
    details.push({
      label: "Your view",
      value: `${localKind === "total" ? "Total" : localKind === "annular" ? "Annular" : "Partial"} eclipse`,
    });
    details.push({
      label: "Maximum obscuration",
      value: `${Math.round(info.obscuration * 100)}% of the Sun's disc area`,
    });
    details.push({
      label: "Partial phase begins",
      value: `${localFull(partialBegin!.time.date.getTime(), loc)} (Sun altitude ${round1(partialBegin!.altitude)}°)`,
    });
    if (totalBegin && totalEnd) {
      details.push({
        label: localKind === "total" ? "Totality" : "Annularity",
        value: `${localFull(totalBegin.time.date.getTime(), loc)} → ${localFull(totalEnd.time.date.getTime(), loc)}`,
      });
    }
    details.push({
      label: "Local maximum",
      value: `${localFull(peakEv!.time.date.getTime(), loc)} (Sun altitude ${round1(peakEv!.altitude)}°)`,
    });
    details.push({
      label: "Partial phase ends",
      value: `${localFull(partialEnd!.time.date.getTime(), loc)} (Sun altitude ${round1(partialEnd!.altitude)}°)`,
    });
  }
  details.push({
    label: "Global type",
    value: `${globalKind.charAt(0).toUpperCase()}${globalKind.slice(1)} solar eclipse`,
  });
  details.push({
    label: "Greatest eclipse",
    value: `${new Date(globalPeakMs).toISOString().replace("T", " ").slice(0, 16)} UTC`,
  });
  details.push({ label: "Greatest eclipse location", value: formatGeo(global.latitude, global.longitude) });

  const description =
    globalKind === "total"
      ? "Along a narrow path the Moon completely covers the Sun's disc and day briefly turns to twilight; outside that path a partial eclipse is seen. Total solar eclipses are rare at any one place, which is why eclipse chasers travel to the path of totality."
      : globalKind === "annular"
        ? "The Moon is too far from Earth (or near the far end of its orbit) to cover the Sun completely, so a bright ring of sunlight — an 'annulus' — remains around the dark lunar disc along the central path. Outside that path a partial eclipse is seen."
        : "The Moon covers only part of the Sun's disc and the Sun is never completely hidden from the regions where the eclipse is visible.";

  return {
    key: `solar-eclipse-${dateSlug}`,
    category: "solar-eclipse",
    title,
    subtitle:
      info && anyLocalUp
        ? `${Math.round(info.obscuration * 100)}% of the Sun's disc area covered at your maximum eclipse`
        : `Greatest eclipse near ${formatGeo(global.latitude, global.longitude)} — not visible from ${locationName(loc)}`,
    description: `${description} A solar eclipse is visible only from the part of Earth crossed by the Moon's shadow and only while the Sun is above the horizon there.`,
    peakUtc: iso(globalPeakMs),
    peakIsApprox: false,
    activityStartUtc: info ? iso(partialBegin?.time.date.getTime() ?? globalPeakMs) : iso(globalPeakMs),
    activityEndUtc: info ? iso(partialEnd?.time.date.getTime() ?? globalPeakMs) : iso(globalPeakMs),
    source: {
      label: "Computed — Astronomy Engine",
      confidence: "high",
      note: "Global eclipse circumstances and local contact times/altitudes are computed by Astronomy Engine for your coordinates. Contact times can differ by a minute or two between models; cloud cover is not included.",
    },
    equipment:
      "Certified solar eclipse glasses (ISO 12312-2) or a purpose-made full-aperture solar filter on binoculars or a telescope. Never use unfiltered optics on the Sun.",
    safetyNote:
      "Never look directly at the Sun without certified solar filters. Sunglasses are not safe. Only during a total eclipse's brief totality — when the Sun is completely covered by the Moon — may filters be removed, and only then.",
    details,
    visibility: {
      status,
      label,
      summary,
      reasons,
      bestTimeUtc: bestTime ? iso(bestTime.getTime()) : null,
      bestTimeLocal: bestTime ? localFull(bestTime.getTime(), loc) : null,
      bestAzimuthDeg: azAtBest,
      bestDirection: azAtBest != null ? compassDirection(azAtBest) : null,
      maxAltitudeDeg: info && peakUp && peakEv ? round1(peakEv.altitude) : sunAltAtBest,
      windowStartUtc: isoOrNull(windowStart),
      windowEndUtc: isoOrNull(windowEnd),
      windowStartLocal: localOrNull(windowStart, loc),
      windowEndLocal: localOrNull(windowEnd, loc),
      sunAltitudeAtBestDeg: sunAltAtBest,
      moonIlluminationPercent: moonInfo ? Math.round(moonInfo.illumination * 100) : null,
      moonAltitudeAtBestDeg: moonInfo ? round1(moonInfo.altitudeDeg) : null,
      practicalNote: anyLocalUp
        ? `From ${locationName(loc)}, ${status === "visible" ? "the eclipse is visible" : "only part of the eclipse is visible"} — check the local times above. Use certified solar filters for every partial phase${localKind === "total" && status === "visible" ? ", and remove them only during totality if you are inside the path of totality" : ""}. ${bortleSentence(loc)}`
        : `The eclipse cannot be seen from ${locationName(loc)}. Times of the eclipse elsewhere are listed above for reference.`,
    },
  };
}

function computeSolarEclipses(fromMs: number, toMs: number, loc: EventLocation): SkyEvent[] {
  const events: SkyEvent[] = [];
  const observer = { latitude: loc.latitude, longitude: loc.longitude };
  let global: GlobalSolarEclipseInfo | null = null;
  try {
    global = SearchGlobalSolarEclipse(new Date(fromMs));
  } catch {
    global = null;
  }
  let guard = 0;
  while (global && global.peak.date.getTime() <= toMs && guard < 20) {
    guard++;
    const g = global;
    let local: LocalSolarEclipseInfo | null = null;
    try {
      const candidate = SearchLocalSolarEclipse(new Date(g.peak.date.getTime() - 18 * HOUR), toObserver(observer));
      if (Math.abs(candidate.peak.time.date.getTime() - g.peak.date.getTime()) < 0.75 * DAY) {
        local = candidate;
      }
    } catch {
      local = null;
    }
    if (g.peak.date.getTime() >= fromMs) {
      events.push(buildSolarEclipse(g, local, loc));
    }
    try {
      global = NextGlobalSolarEclipse(g.peak);
    } catch {
      global = null;
    }
  }
  return events;
}

// ---------------------------------------------------------------------------
// Season markers
// ---------------------------------------------------------------------------

const SEASON_DEFS: {
  field: "mar_equinox" | "jun_solstice" | "sep_equinox" | "dec_solstice";
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  practical: string;
}[] = [
  {
    field: "mar_equinox",
    slug: "march-equinox",
    title: "March equinox",
    subtitle: "The Sun crosses the celestial equator heading north",
    description:
      "The Sun crosses the celestial equator from south to north, marking the start of astronomical spring in the Northern Hemisphere and autumn in the Southern Hemisphere. Day and night are nearly equal around the globe around this date — the word equinox comes from Latin for 'equal night'.",
    practical:
      "At the equinoxes the Sun rises due east and sets due west for observers almost everywhere except near the poles. It is a good time to check your eastern and western horizons.",
  },
  {
    field: "jun_solstice",
    slug: "june-solstice",
    title: "June solstice",
    subtitle: "The Sun reaches its northernmost declination",
    description:
      "The Sun reaches its northernmost declination of the year (about +23.4°) and begins moving south again. This brings the longest day and shortest night to the Northern Hemisphere and the shortest day to the Southern Hemisphere.",
    practical:
      "At the solstice the Sun rises and sets at its most northerly points of the year (in the Northern Hemisphere) and climbs highest at local noon. Observe how long and high the daytime arc is from your location.",
  },
  {
    field: "sep_equinox",
    slug: "september-equinox",
    title: "September equinox",
    subtitle: "The Sun crosses the celestial equator heading south",
    description:
      "The Sun crosses the celestial equator from north to south, marking the start of astronomical autumn in the Northern Hemisphere and spring in the Southern Hemisphere. Day and night are nearly equal around the globe around this date.",
    practical:
      "At the equinoxes the Sun rises due east and sets due west for observers almost everywhere except near the poles. It is a good time to check your eastern and western horizons.",
  },
  {
    field: "dec_solstice",
    slug: "december-solstice",
    title: "December solstice",
    subtitle: "The Sun reaches its southernmost declination",
    description:
      "The Sun reaches its southernmost declination of the year (about −23.4°) and begins moving north again. This brings the shortest day and longest night to the Northern Hemisphere and the longest day to the Southern Hemisphere.",
    practical:
      "At the solstice the Sun rises and sets at its most southerly points of the year (in the Northern Hemisphere) and stays lowest at local noon. Long northern nights are ideal for evening stargazing — weather permitting.",
  },
];

function computeSeasons(fromMs: number, toMs: number, loc: EventLocation): SkyEvent[] {
  const events: SkyEvent[] = [];
  const startYear = new Date(fromMs).getUTCFullYear() - 1;
  const endYear = new Date(toMs).getUTCFullYear() + 1;
  const observer: ObserverPoint = { latitude: loc.latitude, longitude: loc.longitude };
  for (let year = startYear; year <= endYear; year++) {
    const info = Seasons(year);
    for (const def of SEASON_DEFS) {
      const astro: AstroTime = info[def.field];
      const ms = astro.date.getTime();
      if (ms < fromMs || ms > toMs) continue;
      const sunAlt = round1(sunAltitude(new Date(ms), observer));
      const local = localFull(ms, loc);
      const key = `season-${def.slug}-${new Date(ms).getUTCFullYear()}`;
      events.push({
        key,
        category: "other",
        title: def.title,
        subtitle: def.subtitle,
        description: def.description,
        peakUtc: iso(ms),
        peakIsApprox: false,
        activityStartUtc: null,
        activityEndUtc: null,
        source: {
          label: "Computed — Astronomy Engine",
          confidence: "high",
          note: "The instant the Sun's apparent geocentric ecliptic longitude reaches 0°, 90°, 180° or 270°, computed by Astronomy Engine. The instant is the same worldwide and is shown in your local time zone.",
        },
        equipment: "None needed — this is an orbital marker, not an observing target.",
        safetyNote: null,
        details: [
          { label: "Instant (your time)", value: local },
          { label: "Instant (UTC)", value: iso(ms).replace("T", " ").slice(0, 16) + " UTC" },
          {
            label: "Local Sun altitude at that instant",
            value: `${sunAlt > 0 ? "+" : ""}${round1(sunAlt)}° (${sunAlt > 0 ? "daytime" : "night-time"} at your location)`,
          },
        ],
        visibility: {
          status: "global",
          label: "Global marker",
          summary: `A global marker of Earth's orbit — the instant is the same everywhere; it falls at ${local} for ${locationName(loc)}.`,
          reasons: [
            `The exact instant is independent of location; local time at ${locationName(loc)} is ${local}.`,
            "This is not a sky-watching target — the practical note explains what changes in the sky around this date.",
          ],
          bestTimeUtc: iso(ms),
          bestTimeLocal: local,
          bestAzimuthDeg: null,
          bestDirection: null,
          maxAltitudeDeg: null,
          windowStartUtc: null,
          windowEndUtc: null,
          windowStartLocal: null,
          windowEndLocal: null,
          sunAltitudeAtBestDeg: sunAlt,
          moonIlluminationPercent: null,
          moonAltitudeAtBestDeg: null,
          practicalNote: def.practical,
        },
      });
    }
  }
  return events;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export type ComputeEventsOptions = {
  from: Date;
  to: Date;
  location: EventLocation;
};

/**
 * Compute all celestial events in [from, to] for a location. Deterministic and offline:
 * Astronomy Engine handles geometry; meteor shower parameters are curated.
 * Results are sorted by their effective (best local viewing) time.
 */
export function computeEvents({ from, to, location }: ComputeEventsOptions): SkyEvent[] {
  const fromMs = from.getTime();
  const toMs = to.getTime();
  const events: SkyEvent[] = [];

  // Meteor showers: find the peak instant in every year that overlaps the window.
  const startYear = new Date(fromMs).getUTCFullYear() - 1;
  const endYear = new Date(toMs).getUTCFullYear() + 1;
  for (let year = startYear; year <= endYear; year++) {
    for (const shower of METEOR_SHOWERS) {
      const peak = SearchSunLongitude(shower.peakSolarLongitudeDeg, new Date(Date.UTC(year, 0, 1)), 370);
      if (!peak) continue;
      const ms = peak.date.getTime();
      if (ms < fromMs || ms > toMs) continue;
      events.push(buildMeteorEvent(shower, ms, location));
    }
  }

  // Lunar eclipses.
  try {
    let lunar: LunarEclipseInfo | null = SearchLunarEclipse(new Date(fromMs));
    let guard = 0;
    while (lunar && lunar.peak.date.getTime() <= toMs && guard < 60) {
      guard++;
      if (lunar.peak.date.getTime() >= fromMs) events.push(buildLunarEclipse(lunar, location));
      lunar = NextLunarEclipse(lunar.peak);
    }
  } catch {
    // No lunar eclipse found in range.
  }

  events.push(...computeSolarEclipses(fromMs, toMs, location));
  events.push(...computeConjunctions(fromMs, toMs, location));
  events.push(...computeOppositions(fromMs, toMs, location));
  events.push(...computeSeasons(fromMs, toMs, location));

  const effective = (e: SkyEvent): number => new Date(e.visibility.bestTimeUtc ?? e.peakUtc).getTime();
  return events.sort((a, b) => effective(a) - effective(b));
}

/** Local calendar date (YYYY-MM-DD) of the best viewing time (or the peak when not visible). */
export function eventLocalDate(event: SkyEvent, timezone: string): string {
  const t = event.visibility.bestTimeUtc ?? event.peakUtc;
  return localParts(new Date(t), timezone).dateISO;
}

/** Extract the primary year encoded in an event key (used for single-event lookup). */
export function yearFromEventKey(key: string): number | null {
  const match = /(?:^|-)(\d{4})(?:-\d{2}-\d{2})?$/.exec(key);
  if (!match) return null;
  const year = Number(match[1]);
  return year >= 1900 && year <= 2200 ? year : null;
}

/** Recompute events for the year encoded in a key and return the matching event. */
export function findEventByKey(key: string, location: EventLocation): SkyEvent | null {
  const year = yearFromEventKey(key);
  if (!year) return null;
  const from = new Date(Date.UTC(year, 0, 1) - 2 * DAY);
  const to = new Date(Date.UTC(year + 1, 0, 1) + 2 * DAY);
  const events = computeEvents({ from, to, location });
  return events.find((event) => event.key === key) ?? null;
}

export { round1, round2, normalizeDeg360 };
