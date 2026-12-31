import { NextResponse } from "next/server";
import { APOD_PROVIDER_ERROR, getApodForDate } from "@/lib/apod-service";
import { getBackend } from "@/lib/backend/server";

export const dynamic = "force-dynamic";

const STATUS_BY_CODE: Record<string, number> = {
  missing: 400,
  invalid: 400,
  future: 400,
  before_archive: 400,
  not_found: 404,
  rate_limited: 429,
  provider: 502,
};

/**
 * GET /api/apod?date=YYYY-MM-DD
 * Validates the date, serves from `apod_cache` when possible, otherwise calls NASA server-side and
 * caches the normalised payload. Failures are returned as JSON `{ ok: false, code, error }`.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");
  try {
    const backend = await getBackend();
    const result = await getApodForDate(date, backend);
    if (!result.ok) {
      return NextResponse.json(result, {
        status: STATUS_BY_CODE[result.code] ?? 502,
        headers: { "Cache-Control": "no-store" },
      });
    }
    return NextResponse.json(result, {
      headers: { "Cache-Control": result.cached ? "public, max-age=3600, s-maxage=86400" : "public, max-age=1800" },
    });
  } catch {
    return NextResponse.json(
      { ok: false, code: "provider", error: APOD_PROVIDER_ERROR },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
