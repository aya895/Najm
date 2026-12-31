import { bortleLabel, isValidBortle, NELM_BY_BORTLE } from "@/lib/astronomy/visibility";

/**
 * Light-pollution provider interface.
 *
 * The MVP ships no global light-pollution dataset, so the default provider always answers
 * "unavailable" — the UI must say so instead of fabricating a Bortle class. A future dataset
 * provider (e.g. raster tiles from a VIIRS/World Atlas product with compatible licensing) can
 * implement this interface without touching the UI.
 */
export type LightPollutionEstimate = {
  bortle: number;
  source: "dataset";
  label: string;
  nelm: number;
};

export interface LightPollutionProvider {
  readonly id: string;
  readonly displayName: string;
  estimate(latitude: number, longitude: number): Promise<LightPollutionEstimate | null>;
}

/** Default provider: no bundled dataset. Always returns null ("unavailable"). */
export const UNAVAILABLE_LIGHT_POLLUTION_PROVIDER: LightPollutionProvider = {
  id: "none",
  displayName: "No dataset bundled",
  async estimate() {
    return null;
  },
};

export type LightPollutionResult =
  | {
      available: true;
      bortle: number;
      source: "user" | "dataset";
      label: string;
      nelm: number;
      note: string;
    }
  | {
      available: false;
      reason: string;
      /** True when the user gave no self-reported Bortle class either. */
      needsUserEstimate: boolean;
    };

/**
 * Resolve light pollution for a location: a dataset provider first, then the user's own
 * self-reported Bortle estimate. Nothing is ever guessed.
 */
export async function resolveLightPollution(
  latitude: number,
  longitude: number,
  options: { userBortle?: number | null; provider?: LightPollutionProvider } = {},
): Promise<LightPollutionResult> {
  const provider = options.provider ?? UNAVAILABLE_LIGHT_POLLUTION_PROVIDER;
  try {
    const dataset = await provider.estimate(latitude, longitude);
    if (dataset) {
      return {
        available: true,
        bortle: dataset.bortle,
        source: "dataset",
        label: dataset.label || bortleLabel(dataset.bortle),
        nelm: dataset.nelm,
        note: `Estimated from the ${provider.displayName} dataset.`,
      };
    }
  } catch {
    // Fall through to the self-reported estimate.
  }
  if (isValidBortle(options.userBortle)) {
    const bortle = options.userBortle as number;
    return {
      available: true,
      bortle,
      source: "user",
      label: bortleLabel(bortle),
      nelm: NELM_BY_BORTLE[bortle],
      note: "Self-reported estimate — no light-pollution dataset is bundled. You can change it in Settings.",
    };
  }
  return {
    available: false,
    reason: "No light-pollution dataset is bundled for this location and no Bortle estimate has been set.",
    needsUserEstimate: true,
  };
}
