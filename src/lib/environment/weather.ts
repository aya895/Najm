import { z } from "zod";

/**
 * Weather adapter for Open-Meteo (https://open-meteo.com) — free, no API key.
 * Attribution is shown in the UI ("Weather data by Open-Meteo.com", CC BY 4.0).
 * Weather is an optional layer: when it fails, the app says "Weather unavailable"
 * and never invents values.
 */
export const OPEN_METEO_ATTRIBUTION = "Weather data by Open-Meteo.com (CC BY 4.0)";

export type WeatherCurrent = {
  time: string;
  temperatureC: number | null;
  humidityPercent: number | null;
  cloudCoverPercent: number | null;
  visibilityKm: number | null;
  windSpeedKmh: number | null;
  weatherCode: number | null;
  description: string;
};

export type WeatherHour = {
  time: string;
  cloudCoverPercent: number | null;
  visibilityKm: number | null;
  temperatureC: number | null;
};

export type WeatherResult =
  | {
      available: true;
      source: "Open-Meteo";
      attribution: string;
      timezone: string | null;
      current: WeatherCurrent;
      hourly: WeatherHour[];
    }
  | { available: false; reason: string };

const openMeteoSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  timezone: z.string().optional(),
  current: z
    .object({
      time: z.string(),
      temperature_2m: z.number().nullable().optional(),
      relative_humidity_2m: z.number().nullable().optional(),
      cloud_cover: z.number().nullable().optional(),
      visibility: z.number().nullable().optional(),
      wind_speed_10m: z.number().nullable().optional(),
      weather_code: z.number().nullable().optional(),
    })
    .optional(),
  hourly: z
    .object({
      time: z.array(z.string()),
      cloud_cover: z.array(z.number().nullable()).optional(),
      visibility: z.array(z.number().nullable()).optional(),
      temperature_2m: z.array(z.number().nullable()).optional(),
    })
    .optional(),
});

const WMO_DESCRIPTIONS: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  56: "Light freezing drizzle",
  57: "Dense freezing drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  66: "Light freezing rain",
  67: "Heavy freezing rain",
  71: "Slight snow fall",
  73: "Moderate snow fall",
  75: "Heavy snow fall",
  77: "Snow grains",
  80: "Slight rain showers",
  81: "Moderate rain showers",
  82: "Violent rain showers",
  85: "Slight snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with slight hail",
  99: "Thunderstorm with heavy hail",
};

export function describeWeatherCode(code: number | null | undefined): string {
  if (code == null) return "Conditions reported";
  return WMO_DESCRIPTIONS[code] ?? `Weather code ${code}`;
}

/** Build the Open-Meteo request URL. Exported for tests. */
export function buildOpenMeteoUrl(latitude: number, longitude: number): string {
  const params = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    current: "temperature_2m,relative_humidity_2m,cloud_cover,visibility,wind_speed_10m,weather_code",
    hourly: "cloud_cover,visibility,temperature_2m",
    forecast_days: "2",
    timezone: "auto",
  });
  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}

function metresToKm(value: number | null | undefined): number | null {
  if (value == null || !Number.isFinite(value)) return null;
  return Math.round((value / 1000) * 10) / 10;
}

/**
 * Fetch current conditions and the next ~24 hours from Open-Meteo.
 * Never throws: returns `{ available: false, reason }` on any failure.
 */
export async function fetchWeather(
  latitude: number,
  longitude: number,
  options: { fetchImpl?: typeof fetch; timeoutMs?: number; now?: Date } = {},
): Promise<WeatherResult> {
  const doFetch = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 6000;
  try {
    const response = await doFetch(buildOpenMeteoUrl(latitude, longitude), {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { Accept: "application/json" },
      next: { revalidate: 1800 },
    } as RequestInit);
    if (!response.ok) {
      return { available: false, reason: `Open-Meteo returned HTTP ${response.status}.` };
    }
    const parsed = openMeteoSchema.safeParse(await response.json());
    if (!parsed.success || !parsed.data.current) {
      return { available: false, reason: "Open-Meteo returned an unexpected response." };
    }
    const d = parsed.data;
    const cur = d.current!;
    const current: WeatherCurrent = {
      time: cur.time,
      temperatureC: cur.temperature_2m ?? null,
      humidityPercent: cur.relative_humidity_2m ?? null,
      cloudCoverPercent: cur.cloud_cover ?? null,
      visibilityKm: metresToKm(cur.visibility),
      windSpeedKmh: cur.wind_speed_10m ?? null,
      weatherCode: cur.weather_code ?? null,
      description: describeWeatherCode(cur.weather_code),
    };
    const hourly: WeatherHour[] = [];
    if (d.hourly) {
      const nowIso = (options.now ?? new Date()).toISOString().slice(0, 13);
      const startIndex = Math.max(
        0,
        d.hourly.time.findIndex((t) => t.slice(0, 13) >= nowIso),
      );
      const count = 24;
      for (let i = startIndex; i < Math.min(d.hourly.time.length, startIndex + count); i++) {
        hourly.push({
          time: d.hourly.time[i],
          cloudCoverPercent: d.hourly.cloud_cover?.[i] ?? null,
          visibilityKm: metresToKm(d.hourly.visibility?.[i]),
          temperatureC: d.hourly.temperature_2m?.[i] ?? null,
        });
      }
    }
    return {
      available: true,
      source: "Open-Meteo",
      attribution: OPEN_METEO_ATTRIBUTION,
      timezone: d.timezone ?? null,
      current,
      hourly,
    };
  } catch (error) {
    const reason =
      error instanceof Error && error.name === "TimeoutError"
        ? "Open-Meteo timed out."
        : "Open-Meteo could not be reached.";
    return { available: false, reason };
  }
}

/** Simple, transparent observing-quality hint from cloud cover only (never presented as a forecast guarantee). */
export function cloudCoverHint(cloudCoverPercent: number | null | undefined): {
  level: "good" | "marginal" | "poor" | "unknown";
  label: string;
} {
  if (cloudCoverPercent == null) return { level: "unknown", label: "Cloud cover not reported" };
  if (cloudCoverPercent <= 25) return { level: "good", label: "Mostly clear — promising for stargazing" };
  if (cloudCoverPercent <= 60) return { level: "marginal", label: "Partly cloudy — gaps may allow observing" };
  return { level: "poor", label: "Mostly cloudy — observing is unlikely" };
}
