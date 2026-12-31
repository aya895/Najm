import type { ObjectKind } from "@/features/catalog/types";
import type { PracticalStatus, PracticalVisibility, VisibilityInput } from "./types";

/** Typical naked-eye limiting magnitude (NELM) by Bortle dark-sky class. Approximate guide values. */
export const NELM_BY_BORTLE: Record<number, number> = {
  1: 7.8,
  2: 7.3,
  3: 6.8,
  4: 6.3,
  5: 5.8,
  6: 5.3,
  7: 4.8,
  8: 4.3,
  9: 4.0,
};

export const BORTLE_LABELS: Record<number, string> = {
  1: "Excellent dark-sky site",
  2: "Typical truly dark site",
  3: "Rural sky",
  4: "Rural / suburban transition",
  5: "Suburban sky",
  6: "Bright suburban sky",
  7: "Suburban / urban transition",
  8: "City sky",
  9: "Inner-city sky",
};

export function isValidBortle(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 9;
}

export function bortleLabel(value: number | null | undefined): string {
  if (!isValidBortle(value)) return "No estimate set";
  return `Bortle ${value} — ${BORTLE_LABELS[value]}`;
}

/** Assumed naked-eye limit when the user has no Bortle estimate (clearly labelled as an assumption). */
export const ASSUMED_DARK_SKY_NELM = 6.5;

/**
 * Practical visibility gains needed beyond the effective naked-eye limit.
 * Deep-sky objects are extended, so they need extra margin to be seen with the naked eye, and are
 * also harder than point sources through optics.
 */
export const KIND_THRESHOLDS: Record<
  "point" | "cluster" | "deep-sky",
  { nakedMargin: number; aidedGain: number; label: string }
> = {
  point: { nakedMargin: 0, aidedGain: 4.5, label: "point-like object (star, planet or Moon)" },
  cluster: { nakedMargin: 0.5, aidedGain: 4.0, label: "star cluster" },
  "deep-sky": { nakedMargin: 2.0, aidedGain: 3.5, label: "extended deep-sky object (nebula or galaxy)" },
};

function kindBucket(kind: ObjectKind): "point" | "cluster" | "deep-sky" {
  if (kind === "cluster") return "cluster";
  if (kind === "nebula" || kind === "galaxy") return "deep-sky";
  return "point";
}

const LABELS: Record<PracticalStatus, string> = {
  naked_eye_likely: "Naked-eye likely",
  aided_likely: "Optical aid likely needed",
  not_practical: "Not practical now",
  below_horizon: "Below horizon",
  daylight: "Daylight / twilight sky",
  not_visually_observable: "Not visually observable",
  insufficient_data: "Insufficient data",
};

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Classify what a real observer could practically see. This is deliberately independent from the
 * 3D renderer: the idealized sky never dims or hides objects based on this result.
 */
export function classifyPracticalVisibility(input: VisibilityInput): PracticalVisibility {
  const { kind, altitudeDeg, sunAltitudeDeg, magnitude, bortle } = input;

  if (kind === "black-hole") {
    return {
      status: "not_visually_observable",
      label: LABELS.not_visually_observable,
      summary: "Black holes emit no detectable visible light; the marker shows the sky position of the host region.",
      reasons: [
        altitudeDeg > 0
          ? `Marker direction is above the horizon (altitude ${round1(altitudeDeg)}°).`
          : "Marker direction is below the horizon.",
        "No visible-light image can show the black hole itself; published images (e.g. EHT) are radio-interferometry reconstructions.",
      ],
      provenance: "Calculated from object type — not an optical visibility estimate.",
      limitingMagnitude: null,
    };
  }

  if (kind === "sun") {
    if (altitudeDeg <= 0) {
      return {
        status: "below_horizon",
        label: LABELS.below_horizon,
        summary: "The Sun is below the horizon.",
        reasons: [`Sun altitude ${round1(altitudeDeg)}° (horizon = 0°).`],
        provenance: "Calculated altitude, airless geometric horizon.",
        limitingMagnitude: null,
      };
    }
    return {
      status: "daylight",
      label: "Sun is up — daylight",
      summary: "Never look at the Sun without certified solar filters or eclipse glasses.",
      reasons: [
        `Sun altitude ${round1(altitudeDeg)}° — the sky is bright.`,
        "Use purpose-made solar filters on telescopes/binoculars, or ISO 12312-2 eclipse glasses for unaided viewing.",
      ],
      provenance: "Calculated altitude, airless geometric horizon.",
      limitingMagnitude: null,
    };
  }

  if (altitudeDeg <= 0) {
    return {
      status: "below_horizon",
      label: LABELS.below_horizon,
      summary: "Below the horizon — not observable right now.",
      reasons: [`Altitude ${round1(altitudeDeg)}° (horizon = 0°).`],
      provenance: "Calculated altitude, airless geometric horizon.",
      limitingMagnitude: null,
    };
  }

  if (sunAltitudeDeg > -6) {
    const brightSkyReasons = [
      `Sun altitude ${round1(sunAltitudeDeg)}° — civil twilight, nautical twilight or daylight.`,
      "Only the brightest objects (the Moon, and sometimes Venus) can be found in a bright sky.",
    ];
    return {
      status: "daylight",
      label: LABELS.daylight,
      summary:
        kind === "moon"
          ? "Daytime or twilight sky — the Moon is often visible by day, with lower contrast."
          : "The sky is too bright for this object right now.",
      reasons: brightSkyReasons,
      provenance: "Calculated altitude and Sun altitude, airless geometric horizon.",
      limitingMagnitude: null,
    };
  }

  const cloudCoverPct = input.cloudCoverPct ?? null;
  if (cloudCoverPct != null && cloudCoverPct >= 70) {
    return {
      status: "not_practical",
      label: LABELS.not_practical,
      summary: `Cloud cover is forecast at about ${Math.round(cloudCoverPct)}% — likely to block the view.`,
      reasons: [`Cloud cover forecast ≈ ${Math.round(cloudCoverPct)}%.`, `Altitude ${round1(altitudeDeg)}°.`],
      provenance: "Calculated altitude with weather forecast (Open-Meteo).",
      limitingMagnitude: null,
    };
  }

  if (kind === "constellation") {
    return {
      status: "insufficient_data",
      label: "Star pattern",
      summary: "A constellation is a pattern of stars — look for its brightest stars; it has no single magnitude.",
      reasons: [
        `Constellation centre altitude ${round1(altitudeDeg)}°.`,
        sunAltitudeDeg <= -12
          ? "The Sun is below −12°, so astronomical twilight has ended."
          : "The Sun is between −6° and −12° — twilight still brightens the sky.",
      ],
      provenance: "Calculated altitude; no single magnitude applies to a constellation.",
      limitingMagnitude: null,
    };
  }

  if (magnitude == null) {
    return {
      status: "insufficient_data",
      label: LABELS.insufficient_data,
      summary: "No apparent magnitude is available, so practical visibility cannot be classified.",
      reasons: [`Altitude ${round1(altitudeDeg)}°.`, "Apparent magnitude: not available."],
      provenance: "Insufficient input data.",
      limitingMagnitude: null,
    };
  }

  const reasons: string[] = [`Altitude ${round1(altitudeDeg)}° above the horizon.`];
  const bortleKnown = isValidBortle(bortle);
  const nelm = bortleKnown ? NELM_BY_BORTLE[bortle] : ASSUMED_DARK_SKY_NELM;
  const provenance = bortleKnown
    ? `Bortle ${bortle} estimate (${BORTLE_LABELS[bortle]}): naked-eye limit ≈ mag ${nelm.toFixed(1)}.`
    : `No Bortle estimate for this location — assuming a dark-sky naked-eye limit of mag ${ASSUMED_DARK_SKY_NELM.toFixed(1)}.`;

  let moonPenalty = 0;
  if (
    input.moonIllumination != null &&
    input.moonAltitudeDeg != null &&
    input.moonAltitudeDeg > 0 &&
    Number.isFinite(input.moonIllumination)
  ) {
    moonPenalty = round1(1.2 * Math.min(1, Math.max(0, input.moonIllumination)));
    if (moonPenalty >= 0.2) {
      reasons.push(
        `Moonlight (${Math.round(input.moonIllumination * 100)}% illuminated, above the horizon) reduces the effective limit by ${moonPenalty.toFixed(1)} mag.`,
      );
    }
  }

  const effectiveLimit = round1(nelm - moonPenalty);
  const bucket = kindBucket(kind);
  const threshold = KIND_THRESHOLDS[bucket];
  const nakedLimit = round1(effectiveLimit - threshold.nakedMargin);
  const aidedLimit = round1(nakedLimit + threshold.aidedGain);
  const magText = `magnitude ${magnitude.toFixed(1)}`;

  if (cloudCoverPct != null && cloudCoverPct >= 40) {
    reasons.push(`Forecast cloud cover ≈ ${Math.round(cloudCoverPct)}% may make observing difficult.`);
  }
  reasons.push(`Effective naked-eye limit ≈ mag ${effectiveLimit.toFixed(1)}; category: ${threshold.label}.`);

  let status: PracticalStatus;
  let summary: string;
  if (magnitude <= nakedLimit) {
    status = "naked_eye_likely";
    summary = `Likely visible to the naked eye under your sky conditions (${magText} vs naked-eye limit ≈ ${nakedLimit.toFixed(1)}).`;
  } else if (magnitude <= aidedLimit) {
    status = "aided_likely";
    summary = `Too faint for the naked eye here — binoculars or a small telescope are likely needed (${magText} vs naked-eye limit ≈ ${nakedLimit.toFixed(1)}).`;
  } else {
    status = "not_practical";
    summary = `Too faint for typical binoculars or a small telescope under these conditions (${magText}; aided limit ≈ ${aidedLimit.toFixed(1)}).`;
  }

  return {
    status,
    label: LABELS[status],
    summary,
    reasons,
    provenance,
    limitingMagnitude: effectiveLimit,
  };
}
