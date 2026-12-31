import { getMoonInfo } from "@/lib/astronomy/bodies";
import { fetchWeather, type WeatherResult } from "./weather";
import { resolveLightPollution, type LightPollutionResult } from "./light-pollution";

export type EnvironmentMoon = {
  phaseName: string;
  illuminationPercent: number;
  phaseAngleDeg: number;
  distanceKm: number;
  altitudeDeg: number;
  azimuthDeg: number;
};

export type EnvironmentSnapshot = {
  ok: true;
  generatedAt: string;
  location: { latitude: number; longitude: number; bortleEstimate: number | null };
  weather: WeatherResult;
  lightPollution: LightPollutionResult;
  moon: EnvironmentMoon;
};

/**
 * Optional observing conditions for a location: Open-Meteo weather, light pollution
 * (self-reported Bortle or honestly "unavailable") and the current Moon phase. Never throws for
 * weather failures; weather degrades to `{ available: false, reason }`.
 */
export async function getEnvironmentSnapshot(
  input: { latitude: number; longitude: number; bortleEstimate?: number | null },
  options: { now?: Date; fetchImpl?: typeof fetch } = {},
): Promise<EnvironmentSnapshot> {
  const now = options.now ?? new Date();
  const point = { latitude: input.latitude, longitude: input.longitude };
  const [weather, lightPollution] = await Promise.all([
    fetchWeather(input.latitude, input.longitude, { fetchImpl: options.fetchImpl, now }),
    resolveLightPollution(input.latitude, input.longitude, { userBortle: input.bortleEstimate ?? null }),
  ]);
  const moonInfo = getMoonInfo(now, point);
  return {
    ok: true,
    generatedAt: now.toISOString(),
    location: {
      latitude: input.latitude,
      longitude: input.longitude,
      bortleEstimate: input.bortleEstimate ?? null,
    },
    weather,
    lightPollution,
    moon: {
      phaseName: moonInfo.phaseName,
      illuminationPercent: moonInfo.illuminationPercent,
      phaseAngleDeg: Math.round(moonInfo.phaseAngleDeg * 10) / 10,
      distanceKm: Math.round(moonInfo.distanceKm),
      altitudeDeg: Math.round(moonInfo.horizontal.altitude * 10) / 10,
      azimuthDeg: Math.round(moonInfo.horizontal.azimuth * 10) / 10,
    },
  };
}
