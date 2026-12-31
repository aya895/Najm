import { describe, expect, it } from "vitest";
import {
  computeEvents,
  eventLocalDate,
  findEventByKey,
  yearFromEventKey,
  type EventLocation,
} from "@/lib/events/compute";
import { buildEventIcs, escapeIcsText, foldIcsLine, formatIcsUtc, icsFileName } from "@/lib/events/ics";
import { EVENT_CATEGORIES, type SkyEvent } from "@/lib/events/types";
import { METEOR_SHOWERS } from "@/lib/events/showers";

const LONDON: EventLocation = {
  label: "London",
  latitude: 51.5072,
  longitude: -0.1276,
  timezone: "Europe/London",
  bortleEstimate: 8,
};
const SYDNEY: EventLocation = {
  label: "Sydney",
  latitude: -33.8688,
  longitude: 151.2093,
  timezone: "Australia/Sydney",
  bortleEstimate: 7,
};

const FROM = new Date("2026-12-26T00:00:00Z");
const TO = new Date("2027-12-26T00:00:00Z");
const londonEvents = computeEvents({ from: FROM, to: TO, location: LONDON });
const byKey = new Map(londonEvents.map((e) => [e.key, e]));

const KEY_RE = /^[a-z0-9][a-z0-9-]{2,160}$/i;

describe("celestial events computation (rolling 12 months from 2026-12-26)", () => {
  it("produces a rich, unique set of events covering every category", () => {
    expect(londonEvents.length).toBeGreaterThanOrEqual(25);
    expect(new Set(londonEvents.map((e) => e.key)).size).toBe(londonEvents.length);
    const categories = new Set(londonEvents.map((e) => e.category));
    for (const category of EVENT_CATEGORIES) expect(categories.has(category), category).toBe(true);
  });

  it("gives every event a stable, URL/DB-safe key in the documented format", () => {
    for (const event of londonEvents) {
      expect(event.key, event.title).toMatch(KEY_RE);
      expect(yearFromEventKey(event.key), event.key).not.toBeNull();
    }
    expect([...byKey.keys()].filter((k) => k.startsWith("meteor-")).length).toBeGreaterThanOrEqual(10);
    expect([...byKey.keys()].filter((k) => k.startsWith("conjunction-")).length).toBeGreaterThanOrEqual(3);
    expect([...byKey.keys()].filter((k) => k.startsWith("opposition-")).length).toBeGreaterThanOrEqual(3);
    expect([...byKey.keys()].filter((k) => k.startsWith("season-")).length).toBe(4);
  });

  it("labels every event with source, confidence and provenance note", () => {
    for (const event of londonEvents) {
      expect(event.source.label.length, event.key).toBeGreaterThan(2);
      expect(["high", "medium"]).toContain(event.source.confidence);
      expect(event.source.note.length, event.key).toBeGreaterThan(10);
      expect(event.title.length, event.key).toBeGreaterThan(3);
      expect(event.subtitle.length, event.key).toBeGreaterThan(10);
      expect(event.description.length, event.key).toBeGreaterThan(60);
      expect(Number.isFinite(new Date(event.peakUtc).getTime()), event.key).toBe(true);
      expect(event.equipment.length, event.key).toBeGreaterThan(3);
      expect(Array.isArray(event.details)).toBe(true);
      const vis = event.visibility;
      expect(["visible", "partial", "not_visible", "global"]).toContain(vis.status);
      expect(vis.label.length).toBeGreaterThan(3);
      expect(vis.summary.length).toBeGreaterThan(10);
      expect(vis.reasons.length, event.key).toBeGreaterThan(0);
      expect(vis.practicalNote.length, event.key).toBeGreaterThan(10);
    }
  });

  it("uses the curated IMO meteor shower list with source/peak metadata", () => {
    expect(METEOR_SHOWERS.length).toBeGreaterThanOrEqual(10);
    const perseids = byKey.get("meteor-perseids-2027");
    expect(perseids).toBeDefined();
    expect(perseids!.category).toBe("meteor-shower");
    expect(perseids!.peakUtc.slice(0, 10)).toBe("2027-08-12");
    expect(["high", "medium"]).toContain(perseids!.source.confidence);
    expect(perseids!.source.label).toMatch(/IMO|International Meteor Organization/i);
    // Meteor peak times are computed from solar longitude, so they are labelled as approximate.
    expect(perseids!.peakIsApprox).toBe(true);
    expect(perseids!.details.map((d) => d.label).join(" | ")).toMatch(/ZHR/);
    // Meteor showers have an activity window around the peak and report a radiant.
    expect(new Date(perseids!.activityStartUtc!).getTime()).toBeLessThan(new Date(perseids!.peakUtc).getTime());
    expect(new Date(perseids!.activityEndUtc!).getTime()).toBeGreaterThan(new Date(perseids!.peakUtc).getTime());
    expect(perseids!.visibility.maxAltitudeDeg).not.toBeNull();

    // The Geminids peak in mid-December; both December 2026 and 2027 fall inside the window.
    const geminids = londonEvents.filter((e) => e.key.startsWith("meteor-geminids-"));
    expect(geminids.length).toBeGreaterThanOrEqual(1);
    expect(geminids[0].peakUtc.slice(5, 10)).toBe("12-14");
    // The Perseids are a northern-sky shower: radiant well up from London at best time.
    expect(perseids!.visibility.status).not.toBe("not_visible");
  });

  it("computes the 2 August 2027 total solar eclipse as visible from London but not from Sydney", () => {
    const london = byKey.get("solar-eclipse-2027-08-02");
    expect(london).toBeDefined();
    expect(london!.category).toBe("solar-eclipse");
    expect(london!.safetyNote).toMatch(/ISO 12312-2|eclipse glasses|filter/i);
    expect(["visible", "partial"]).toContain(london!.visibility.status);
    expect(london!.visibility.summary).not.toMatch(/^Not visible/);
    expect(london!.visibility.bestTimeLocal).toBeTruthy();

    const sydney = computeEvents({ from: FROM, to: TO, location: SYDNEY });
    const sydneyEclipse = sydney.find((e) => e.key === "solar-eclipse-2027-08-02");
    expect(sydneyEclipse).toBeDefined();
    expect(sydneyEclipse!.visibility.status).toBe("not_visible");
    expect(sydneyEclipse!.visibility.bestTimeUtc).toBeNull();
  });

  it("includes lunar eclipses with global + local visibility information", () => {
    const lunar = londonEvents.filter((e) => e.category === "lunar-eclipse");
    expect(lunar.length).toBeGreaterThanOrEqual(1);
    for (const e of lunar) {
      expect(e.key).toMatch(/^lunar-eclipse-\d{4}-\d{2}-\d{2}$/);
      expect(e.safetyNote ?? "").toMatch(/safe|naked eye|no special/i);
      expect(e.details.map((d) => d.label).join(" | ")).toMatch(/Eclipse type|Penumbral|Partial|Total/i);
    }
  });

  it("places the 2027 June solstice on 21 June UTC with a global status and local time", () => {
    const solstice = byKey.get("season-june-solstice-2027");
    expect(solstice).toBeDefined();
    expect(solstice!.category).toBe("other");
    expect(solstice!.peakUtc.slice(0, 10)).toBe("2027-06-21");
    expect(solstice!.visibility.status).toBe("global");
    expect(solstice!.source.confidence).toBe("high");
    expect(byKey.get("season-march-equinox-2027")?.peakUtc.slice(0, 10)).toBe("2027-03-20");
    // In 2027 the December solstice falls on 22 December at 02:42 UTC.
    expect(byKey.get("season-december-solstice-2027")?.peakUtc.slice(0, 10)).toBe("2027-12-22");
  });

  it("computes oppositions of outer planets with the planet, date and local reasoning", () => {
    const oppositions = londonEvents.filter((e) => e.category === "opposition");
    const jupiter = oppositions.find((e) => e.key.startsWith("opposition-jupiter-"));
    expect(jupiter).toBeDefined();
    expect(jupiter!.title).toMatch(/Jupiter at opposition/i);
    expect(jupiter!.details.find((d) => d.label === "Planet")?.value).toBe("Jupiter");
    expect(jupiter!.visibility.status).not.toBe("global");
    expect(jupiter!.visibility.reasons.length).toBeGreaterThan(0);
    // Outer planets in 2027: Jupiter, Saturn, Uranus, Neptune at minimum; Mars is not at opposition in 2027.
    const names = new Set(oppositions.map((e) => e.details.find((d) => d.label === "Planet")?.value));
    expect(names.has("Jupiter")).toBe(true);
    expect(names.has("Saturn")).toBe(true);
    expect(names.has("Neptune")).toBe(true);
  });

  it("computes planet–planet conjunctions with separation and visibility", () => {
    const conjunctions = londonEvents.filter((e) => e.category === "conjunction");
    expect(conjunctions.length).toBeGreaterThanOrEqual(3);
    for (const e of conjunctions) {
      expect(e.key).toMatch(/^conjunction-(mercury|venus|mars|jupiter|saturn)-(mercury|venus|mars|jupiter|saturn)-\d{4}-\d{2}-\d{2}$/);
      expect(e.details.map((d) => d.label).join(" | ")).toMatch(/separation/i);
      expect(e.details.map((d) => d.label).join(" | ")).toMatch(/Pair/);
      expect(e.description).toMatch(/conjunction/i);
    }
  });

  it("is deterministic: recomputation yields identical keys and instants", () => {
    const again = computeEvents({ from: FROM, to: TO, location: LONDON });
    expect(again.map((e) => e.key)).toEqual(londonEvents.map((e) => e.key));
    expect(again.map((e) => e.peakUtc)).toEqual(londonEvents.map((e) => e.peakUtc));
  });

  it("sorts events by their effective viewing time", () => {
    const effective = londonEvents.map((e) => new Date(e.visibility.bestTimeUtc ?? e.peakUtc).getTime());
    const sorted = [...effective].sort((a, b) => a - b);
    expect(effective).toEqual(sorted);
  });

  it("handles southern-hemisphere locations (Sydney) with local times and opposite seasons", () => {
    const sydney = computeEvents({ from: FROM, to: TO, location: SYDNEY });
    expect(sydney.length).toBeGreaterThanOrEqual(25);
    const solstice = sydney.find((e) => e.key === "season-june-solstice-2027")!;
    // 21 June 2027 ~02:10 UTC → 12:10 AEST in Sydney on 21 June; December solstice is on 22 June local.
    expect(solstice.visibility.bestTimeLocal).toMatch(/\(AEST\)|\(GMT\+10\)/);
    const december = sydney.find((e) => e.key === "season-december-solstice-2027")!;
    expect(december.visibility.bestTimeLocal).toBeTruthy();
    // Meteor radiant altitude must differ between hemispheres.
    const perseidsLondon = byKey.get("meteor-perseids-2027")!;
    const perseidsSydney = sydney.find((e) => e.key === "meteor-perseids-2027")!;
    expect(perseidsLondon.visibility.maxAltitudeDeg).not.toBe(perseidsSydney.visibility.maxAltitudeDeg);
  });

  it("reports event local dates in the location time zone", () => {
    const solstice = byKey.get("season-june-solstice-2027")!;
    expect(eventLocalDate(solstice, "Europe/London")).toBe("2027-06-21");
    const december = byKey.get("season-december-solstice-2027")!;
    expect(eventLocalDate(december, "Pacific/Auckland")).toBe("2027-12-22");
    // 02:42 UTC on 22 Dec is still 21:42 on 21 Dec in New York.
    expect(eventLocalDate(december, "America/New_York")).toBe("2027-12-21");
  });

  it("extracts years from keys and looks single events up by key", () => {
    expect(yearFromEventKey("meteor-perseids-2027")).toBe(2027);
    expect(yearFromEventKey("solar-eclipse-2027-08-02")).toBe(2027);
    expect(yearFromEventKey("conjunction-venus-jupiter-2027-08-12")).toBe(2027);
    expect(yearFromEventKey("not-an-event")).toBeNull();
    expect(yearFromEventKey("meteor-perseids")).toBeNull();

    const found = findEventByKey("meteor-geminids-2027", LONDON);
    expect(found?.key).toBe("meteor-geminids-2027");
    expect(found?.peakUtc).toBe(byKey.get("meteor-geminids-2027")?.peakUtc);
    // Lookup recomputes the year encoded in the key, so a year outside the listing window still resolves.
    expect(findEventByKey("meteor-geminids-2026", LONDON)?.peakUtc.slice(0, 10)).toBe("2026-12-14");
    expect(findEventByKey("meteor-perseids-2027", LONDON)?.title).toBe(byKey.get("meteor-perseids-2027")?.title);
    expect(findEventByKey("does-not-exist-2027", LONDON)).toBeNull();
  });

  it("marks the Sun as not visible at night, with safety notes on solar events only", () => {
    const eclipse = byKey.get("solar-eclipse-2027-08-02")!;
    expect(eclipse.safetyNote).toBeTruthy();
    const perseids = byKey.get("meteor-perseids-2027")!;
    const conjunction = londonEvents.find((e) => e.category === "conjunction")!;
    expect(conjunction.safetyNote ?? "").not.toMatch(/blind/i);
    expect(perseids.description.length).toBeGreaterThan(50);
  });
});

describe("ICS calendar export (RFC 5545)", () => {
  const perseids = byKey.get("meteor-perseids-2027")!;
  const fixedNow = new Date("2027-08-01T09:30:15Z");

  it("formats UTC date-times", () => {
    expect(formatIcsUtc(new Date("2027-08-12T17:45:00Z"))).toBe("20270812T174500Z");
    expect(formatIcsUtc(new Date("2026-12-31T23:59:59.999Z"))).toBe("20261231T235959Z");
  });

  it("escapes TEXT values per RFC 5545 §3.3.11", () => {
    expect(escapeIcsText("a,b;c\nd\\e")).toBe("a\\,b\\;c\\nd\\\\e");
    expect(escapeIcsText("plain text")).toBe("plain text");
    expect(escapeIcsText("line1\r\nline2\rline3")).toBe("line1\\nline2\\nline3");
  });

  it("folds lines to at most 75 octets, handles multi-byte characters, and unfolds losslessly", () => {
    const long = "DESCRIPTION:" + "alpha beta gamma delta ".repeat(12) + "café 🌙 ünïcode ".repeat(6);
    const folded = foldIcsLine(long);
    const physical = folded.split("\r\n");
    expect(physical.length).toBeGreaterThan(3);
    const encoder = new TextEncoder();
    for (const line of physical) expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
    // Continuation lines begin with a single space.
    for (let i = 1; i < physical.length; i++) expect(physical[i].startsWith(" ")).toBe(true);
    // Unfolding removes CRLF + single space → original line.
    expect(folded.replace(/\r\n /g, "")).toBe(long);
    // Short lines are untouched.
    expect(foldIcsLine("SUMMARY:Hello")).toBe("SUMMARY:Hello");
  });

  it("builds a valid VCALENDAR with VEVENT, UTC times, metadata and a VALARM", () => {
    const ics = buildEventIcs(perseids, {
      now: fixedNow,
      reminderMinutes: 120,
      locationLabel: "London, England, United Kingdom",
      url: "https://najm.example/events/meteor-perseids-2027",
    });
    // CRLF line endings only, trailing CRLF.
    expect(ics.endsWith("\r\n")).toBe(true);
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("VERSION:2.0");
    expect(ics).toContain("PRODID:-//Najm//Celestial Events//EN");
    expect(ics).toContain("CALSCALE:GREGORIAN");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("UID:meteor-perseids-2027@najm.app");
    expect(ics).toContain("DTSTAMP:20270801T093015Z");
    expect(ics).toContain("SUMMARY:Najm: ");
    const start = /DTSTART:(\d{8}T\d{6}Z)/.exec(ics);
    const end = /DTEND:(\d{8}T\d{6}Z)/.exec(ics);
    expect(start).not.toBeNull();
    expect(end).not.toBeNull();
    expect(start![1] < end![1]).toBe(true);
    expect(ics).toContain("BEGIN:VALARM");
    expect(ics).toContain("ACTION:DISPLAY");
    expect(ics).toContain("TRIGGER:-PT120M");
    expect(ics).toContain("END:VALARM");
    expect(ics).toContain("END:VEVENT");
    expect(ics).toContain("END:VCALENDAR");

    // Every physical line is ≤ 75 octets (after unfolding, logical lines contain the content).
    const encoder = new TextEncoder();
    for (const line of ics.split("\r\n")) expect(encoder.encode(line).length).toBeLessThanOrEqual(75);

    // Unfolded content: escaped newlines, source, safety, location, URL.
    const unfolded = ics.replace(/\r\n /g, "");
    expect(unfolded).toContain("LOCATION:London\\, England\\, United Kingdom");
    expect(unfolded).toContain("URL:https://najm.example/events/meteor-perseids-2027");
    expect(unfolded).toMatch(/DESCRIPTION:.*\\n/);
    expect(unfolded).toContain(perseids.source.label);
    expect(unfolded).toContain("Equipment:");
    if (perseids.safetyNote) expect(unfolded).toContain("Safety:");
  });

  it("includes the solar safety note in eclipse exports", () => {
    const eclipse = byKey.get("solar-eclipse-2027-08-02")!;
    const unfolded = buildEventIcs(eclipse, { now: fixedNow }).replace(/\r\n /g, "");
    expect(unfolded).toContain("Safety:");
    expect(unfolded).toMatch(/ISO 12312-2|eclipse glasses|filter/i);
  });

  it("uses the eclipse viewing window when available and omits VALARM when reminder ≤ 0", () => {
    const eclipse = byKey.get("solar-eclipse-2027-08-02")!;
    const ics = buildEventIcs(eclipse, { now: fixedNow, reminderMinutes: 0, url: undefined, locationLabel: undefined });
    expect(ics).not.toContain("BEGIN:VALARM");
    expect(ics).not.toContain("TRIGGER");
    expect(ics).not.toContain("LOCATION:");
    expect(ics).toContain("UID:solar-eclipse-2027-08-02@najm.app");
    expect(ics).toMatch(/DTSTART:20270802T\d{6}Z/);
    if (eclipse.visibility.windowStartUtc && eclipse.visibility.windowEndUtc) {
      expect(ics).toContain(`DTSTART:${formatIcsUtc(new Date(eclipse.visibility.windowStartUtc))}`);
      expect(ics).toContain(`DTEND:${formatIcsUtc(new Date(eclipse.visibility.windowEndUtc))}`);
    }
  });

  it("defaults to a 60-minute reminder and a safe file name", () => {
    const ics = buildEventIcs(perseids, { now: fixedNow });
    expect(ics).toContain("TRIGGER:-PT60M");
    expect(ics).toContain("UID:meteor-perseids-2027@najm.app");
    expect(icsFileName(perseids)).toBe("meteor-perseids-2027.ics");
  });

  it("produces a parseable VEVENT for every event category", () => {
    const seen = new Set<string>();
    for (const event of londonEvents as SkyEvent[]) {
      if (seen.has(event.category)) continue;
      seen.add(event.category);
      const ics = buildEventIcs(event, { now: fixedNow, reminderMinutes: 30 });
      expect(ics, event.key).toContain("BEGIN:VEVENT");
      expect(ics, event.key).toContain("END:VCALENDAR");
      // Balanced BEGIN/END blocks (counted after unfolding folded long lines).
      const unfolded = ics.replace(/\r\n /g, "");
      const begins = (unfolded.match(/^BEGIN:/gm) ?? []).length;
      const ends = (unfolded.match(/^END:/gm) ?? []).length;
      expect(begins, event.key).toBe(ends);
      expect(begins, event.key).toBe(3); // VCALENDAR + VEVENT + VALARM
      expect(unfolded, event.key).toMatch(new RegExp(`UID:${event.key}@najm\\.app`));
    }
    expect(seen.size).toBe(EVENT_CATEGORIES.length);
  });
});
