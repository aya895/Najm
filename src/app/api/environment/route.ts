import { NextResponse } from "next/server";
import { z } from "zod";
import { getEnvironmentSnapshot } from "@/lib/environment/service";

export const dynamic = "force-dynamic";

const querySchema = z.object({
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
  bortle: z
    .union([z.literal(""), z.coerce.number().int().min(1).max(9)])
    .optional()
    .transform((v) => (v === "" || v == null ? null : v)),
});

/**
 * GET /api/environment?lat=&lng=&bortle=
 * Weather (Open-Meteo, gracefully "unavailable"), light pollution (self-reported Bortle or
 * "unavailable" — never fabricated) and the current Moon phase for the location.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    lat: searchParams.get("lat") ?? "",
    lng: searchParams.get("lng") ?? "",
    bortle: searchParams.get("bortle") ?? "",
  });
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Provide lat and lng." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  try {
    const snapshot = await getEnvironmentSnapshot({
      latitude: parsed.data.lat,
      longitude: parsed.data.lng,
      bortleEstimate: parsed.data.bortle,
    });
    return NextResponse.json(snapshot, {
      headers: { "Cache-Control": "public, max-age=300, s-maxage=1800, stale-while-revalidate=600" },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Observing conditions could not be assembled right now. Please try again." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
