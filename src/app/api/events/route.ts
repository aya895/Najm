import { NextResponse } from "next/server";
import { getEventsWindow, parseEventsQuery } from "@/lib/events/service";

export const dynamic = "force-dynamic";

/**
 * GET /api/events?lat=&lng=&tz=&from=&to=[&label=&bortle=]
 * Computed eclipses, conjunctions, oppositions, season markers and curated IMO meteor showers
 * with location-specific visibility. Cached in-process (LRU) and via Cache-Control.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = parseEventsQuery(searchParams);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const response = getEventsWindow(parsed.value);
    return NextResponse.json(response, {
      headers: { "Cache-Control": "public, max-age=600, s-maxage=3600, stale-while-revalidate=600" },
    });
  } catch {
    return NextResponse.json(
      { error: "Celestial events could not be calculated right now. Please try again." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
