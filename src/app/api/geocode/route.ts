import { NextResponse } from "next/server";
import { z } from "zod";
import {
  coordinateLabel,
  GeocodeError,
  NOMINATIM_ATTRIBUTION,
  reverseGeocode,
  searchPlaces,
  timezoneForCoordinates,
  type GeocodeResponse,
  type PlaceResult,
} from "@/lib/geocoding";

export const dynamic = "force-dynamic";

const CACHE_HEADERS = { "Cache-Control": "public, max-age=300, s-maxage=86400, stale-while-revalidate=3600" };
const NO_STORE = { "Cache-Control": "no-store" };

const searchSchema = z
  .string()
  .trim()
  .min(2, "Type at least two characters to search for a place.")
  .max(120, "Search text is too long. Try a shorter place name.");

const coordinateSchema = z.object({
  lat: z.coerce
    .number()
    .finite()
    .min(-90, "Latitude must be between -90 and 90.")
    .max(90, "Latitude must be between -90 and 90."),
  lng: z.coerce
    .number()
    .finite()
    .min(-180, "Longitude must be between -180 and 180.")
    .max(180, "Longitude must be between -180 and 180."),
});

function errorResponse(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: NO_STORE });
}

/**
 * Nominatim proxy (OpenStreetMap).
 *   GET /api/geocode?q=Manchester        → { mode: "search", results: PlaceResult[], attribution }
 *   GET /api/geocode?lat=51.5&lng=-0.12  → { mode: "reverse", result: PlaceResult | null, fallback, attribution }
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");

  if (q != null) {
    const parsed = searchSchema.safeParse(q);
    if (!parsed.success) return errorResponse(parsed.error.issues[0]?.message ?? "Invalid search query.", 400);
    try {
      const results = await searchPlaces(parsed.data);
      const body: GeocodeResponse = { mode: "search", results, attribution: NOMINATIM_ATTRIBUTION };
      return NextResponse.json(body, { headers: CACHE_HEADERS });
    } catch (error) {
      if (error instanceof GeocodeError) return errorResponse(error.message, error.status);
      return errorResponse("Place search is unavailable right now. Check your connection and try again.", 502);
    }
  }

  const latRaw = searchParams.get("lat");
  const lngRaw = searchParams.get("lng");
  if (latRaw != null && lngRaw != null) {
    const parsed = coordinateSchema.safeParse({ lat: latRaw, lng: lngRaw });
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message ?? "Coordinates are out of range.", 400);
    }
    const { lat, lng } = parsed.data;
    const latitude = Math.round(lat * 10000) / 10000;
    const longitude = Math.round(lng * 10000) / 10000;
    const fallback: PlaceResult = {
      label: coordinateLabel(latitude, longitude),
      name: "Selected coordinates",
      latitude,
      longitude,
      timezone: timezoneForCoordinates(latitude, longitude),
      country: null,
    };
    let result: PlaceResult | null = null;
    try {
      result = await reverseGeocode(latitude, longitude);
    } catch {
      // Reverse geocoding is a nice-to-have: the coordinate-based fallback is always usable.
      result = null;
    }
    const body: GeocodeResponse = { mode: "reverse", result, fallback, attribution: NOMINATIM_ATTRIBUTION };
    return NextResponse.json(body, { headers: CACHE_HEADERS });
  }

  return errorResponse("Provide q to search for a place, or both lat and lng to reverse geocode.", 400);
}
