import { NextResponse } from "next/server";
import { z } from "zod";
import { isValidTimeZone } from "@/lib/astronomy/time";
import { findEventByKey } from "@/lib/events/compute";
import { buildEventIcs, icsFileName } from "@/lib/events/ics";
import { coordinateLabel } from "@/lib/geocoding";

export const dynamic = "force-dynamic";

const keySchema = z.string().regex(/^[a-z0-9][a-z0-9-]{2,120}$/i, "Invalid event key.");

const querySchema = z.object({
  lat: z.coerce.number().finite().min(-90).max(90),
  lng: z.coerce.number().finite().min(-180).max(180),
  tz: z.string().trim().min(1).max(64).refine(isValidTimeZone, "Invalid IANA time zone."),
  label: z.string().max(300).optional(),
  lead: z
    .string()
    .trim()
    .regex(/^\d{1,5}$/)
    .transform((v) => Number(v))
    .refine((v) => v >= 0 && v <= 10080, "Reminder lead time must be between 0 and 10080 minutes.")
    .optional(),
});

function plainError(message: string, status: number) {
  return new NextResponse(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

/**
 * GET /api/events/[key]/calendar.ics?lat=&lng=&tz=&label=&lead=
 * Downloads one event as an RFC 5545 iCalendar file with a VALARM reminder (when `lead` > 0).
 * Visibility, local times and descriptions are recalculated for the supplied location.
 */
export async function GET(request: Request, context: { params: Promise<{ key: string }> }) {
  const { key } = await context.params;
  const parsedKey = keySchema.safeParse(key);
  if (!parsedKey.success) return plainError("Invalid event key.", 400);

  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    lat: searchParams.get("lat") ?? "",
    lng: searchParams.get("lng") ?? "",
    tz: searchParams.get("tz") ?? "",
    label: searchParams.get("label") ?? undefined,
    lead: searchParams.get("lead") ?? undefined,
  });
  if (!parsed.success) {
    return plainError(parsed.error.issues[0]?.message ?? "Invalid calendar request.", 400);
  }
  const { lat, lng, tz } = parsed.data;
  const rawLabel = (parsed.data.label ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const label = rawLabel.slice(0, 120) || coordinateLabel(lat, lng);

  let event;
  try {
    event = findEventByKey(parsedKey.data, { label, latitude: lat, longitude: lng, timezone: tz });
  } catch {
    return plainError("The event could not be calculated for this location.", 500);
  }
  if (!event) return plainError("Event not found. It may fall outside the calculated range for this key.", 404);

  const origin = new URL(request.url).origin;
  const ics = buildEventIcs(event, {
    reminderMinutes: parsed.data.lead ?? 60,
    locationLabel: label,
    url: `${origin}/events/${encodeURIComponent(event.key)}`,
    now: new Date(),
  });

  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${icsFileName(event)}"`,
      "Cache-Control": "private, max-age=0, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
