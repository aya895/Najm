// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EventsResponse, SkyEvent } from "@/lib/events/types";
import type { AppLocation } from "@/features/location/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
}));

vi.mock("@/features/events/actions", () => ({
  saveEventAction: vi.fn(),
  removeSavedEventAction: vi.fn(),
}));

vi.mock("@/features/location/actions", () => ({
  saveProfileLocation: vi.fn(async () => ({ ok: true, persisted: true })),
}));

import { EventsExplorer } from "@/features/events/components/events-explorer";
import { LocationProvider } from "@/features/location/location-provider";

const MANCHESTER: AppLocation = {
  label: "Manchester, England, United Kingdom",
  latitude: 53.4794,
  longitude: -2.2453,
  timezone: "Europe/London",
  bortleEstimate: 5,
  bortleSource: "user",
  source: "profile",
};

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function makeEvent(overrides: Partial<SkyEvent> & Pick<SkyEvent, "key" | "title" | "category" | "peakUtc">): SkyEvent {
  return {
    subtitle: `${overrides.title} subtitle`,
    description: "What to expect.",
    peakIsApprox: false,
    activityStartUtc: null,
    activityEndUtc: null,
    source: { label: "Astronomy Engine", confidence: "high", note: "Calculated." },
    equipment: "Naked eye",
    safetyNote: null,
    details: [{ label: "Best time", value: "20:00" }],
    visibility: {
      status: "visible",
      label: "Visible from Manchester",
      summary: "Well placed in the evening sky.",
      reasons: ["Best time is 20:00 local."],
      bestTimeUtc: overrides.peakUtc,
      bestTimeLocal: "20:00",
      bestAzimuthDeg: 180,
      bestDirection: "S",
      maxAltitudeDeg: 42,
      windowStartUtc: null,
      windowEndUtc: null,
      windowStartLocal: null,
      windowEndLocal: null,
      sunAltitudeAtBestDeg: -20,
      moonIlluminationPercent: 20,
      moonAltitudeAtBestDeg: -10,
      practicalNote: "Dark skies after astronomical twilight.",
    },
    ...overrides,
  };
}

function buildEvents(now: Date): SkyEvent[] {
  const todayNoon = new Date(`${isoDay(now)}T12:00:00Z`);
  const later = addDays(todayNoon, 5);
  later.setUTCHours(22, 0, 0, 0);
  return [
    makeEvent({
      key: "meteor-test-shower",
      title: "Test meteor shower",
      category: "meteor-shower",
      peakUtc: todayNoon.toISOString(),
      visibility: {
        ...makeEvent({ key: "x", title: "x", category: "meteor-shower", peakUtc: todayNoon.toISOString() }).visibility,
        status: "visible",
        label: "Visible from Manchester",
      },
    }),
    makeEvent({
      key: "solar-test-eclipse",
      title: "Test solar eclipse",
      category: "solar-eclipse",
      peakUtc: later.toISOString(),
      safetyNote: "Never look at the Sun without certified solar filters.",
      visibility: {
        ...makeEvent({ key: "x", title: "x", category: "meteor-shower", peakUtc: todayNoon.toISOString() }).visibility,
        status: "partial",
        label: "Partial from Manchester",
      },
    }),
  ];
}

function responseFor(requestUrl: string, events: SkyEvent[]): EventsResponse {
  const url = new URL(requestUrl, "http://localhost");
  return {
    generatedAt: new Date().toISOString(),
    from: url.searchParams.get("from") ?? "",
    to: url.searchParams.get("to") ?? "",
    location: {
      label: MANCHESTER.label,
      latitude: MANCHESTER.latitude,
      longitude: MANCHESTER.longitude,
      timezone: MANCHESTER.timezone,
      bortleEstimate: MANCHESTER.bortleEstimate,
    },
    events,
  };
}

function renderExplorer(signedIn = false, initialSavedKeys: string[] = []) {
  return render(
    <LocationProvider initialProfileLocation={MANCHESTER} signedIn={signedIn}>
      <EventsExplorer initialSavedKeys={initialSavedKeys} reminderLeadMinutes={60} signedIn={signedIn} />
    </LocationProvider>,
  );
}

describe("EventsExplorer", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("loads location-specific events, filters by category, renders the calendar and resets filters", async () => {
    const events = buildEvents(new Date());
    const fetchMock = vi.fn(async (input: RequestInfo | URL) =>
      new Response(JSON.stringify(responseFor(String(input), events)), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    renderExplorer();
    const list = await screen.findByTestId("upcoming-events-list", {}, { timeout: 3000 });
    expect(screen.getByTestId("events-location-label")).toHaveTextContent("Manchester, England, United Kingdom");
    expect(within(list).getAllByTestId("event-card")).toHaveLength(2);
    expect(within(list).getByText("Test meteor shower")).toBeInTheDocument();
    expect(within(list).getByText("Test solar eclipse")).toBeInTheDocument();
    const detailLinks = within(list)
      .getAllByRole("link")
      .filter((link) => /^\/login\?next=%2Fevents%2F/.test(link.getAttribute("href") ?? ""));
    expect(detailLinks).toHaveLength(4);

    const calls = fetchMock.mock.calls.map(([url]) => String(url));
    expect(calls.some((url) => url.startsWith("/api/events?"))).toBe(true);
    expect(calls.some((url) => url.includes("lat=53.4794") && url.includes("lng=-2.2453") && url.includes("tz=Europe%2FLondon"))).toBe(true);

    // Category filter narrows the upcoming list and updates the live note.
    fireEvent.click(screen.getByTestId("events-category-meteor-shower"));
    await waitFor(() => expect(within(screen.getByTestId("upcoming-events-list")).getAllByTestId("event-card")).toHaveLength(1));
    expect(within(screen.getByTestId("upcoming-events-list")).getByTestId("event-card")).toHaveAttribute("data-category", "meteor-shower");
    expect(screen.getByText(/Meteor shower filter active\./)).toBeInTheDocument();

    // Empty state via a filter with no matches, then clear.
    fireEvent.click(screen.getByTestId("events-category-opposition"));
    expect(await screen.findByText("No events match these filters")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("events-clear-filters"));
    await waitFor(() => expect(within(screen.getByTestId("upcoming-events-list")).getAllByTestId("event-card")).toHaveLength(2));

    // Calendar shows a dot for the event day (today in the location's time zone) and navigates months.
    const calendar = screen.getByTestId("month-calendar");
    fireEvent.click(within(calendar).getByTestId("calendar-today"));
    const selectedDay = calendar.querySelector('[data-selected="true"]');
    expect(selectedDay).not.toBeNull();
    expect(selectedDay).toHaveAttribute("data-has-events", "true");
    expect(within(calendar).getByTestId("calendar-day-events")).toBeInTheDocument();
    const labelBefore = within(calendar).getByTestId("calendar-month-label").textContent;
    fireEvent.click(within(calendar).getByTestId("calendar-next-month"));
    expect(within(screen.getByTestId("month-calendar")).getByTestId("calendar-month-label").textContent).not.toBe(labelBefore);
    fireEvent.click(within(screen.getByTestId("month-calendar")).getByTestId("calendar-prev-month"));
    expect(within(screen.getByTestId("month-calendar")).getByTestId("calendar-month-label").textContent).toBe(labelBefore);

    // Signed-in only: saved-only toggle shows an empty state when nothing is saved.
    expect(screen.queryByTestId("events-saved-toggle")).not.toBeInTheDocument();
  });

  it("supports the signed-in Saved only toggle and shows the empty state with clear filters", async () => {
    const events = buildEvents(new Date());
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) =>
        new Response(JSON.stringify(responseFor(String(input), events)), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    renderExplorer(true, []);
    await screen.findByTestId("upcoming-events-list", {}, { timeout: 3000 });
    const toggle = screen.getByTestId("events-saved-toggle");
    expect(toggle).toHaveTextContent("Saved only");
    expect(toggle).toHaveTextContent("0");
    fireEvent.click(toggle);
    expect(await screen.findByText("No saved events match these filters")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("events-clear-filters"));
    await waitFor(() => expect(within(screen.getByTestId("upcoming-events-list")).getAllByTestId("event-card")).toHaveLength(2));
  });

  it("shows an error state with retry when the events request fails, then recovers", async () => {
    const events = buildEvents(new Date());
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("Network down"))
      .mockRejectedValueOnce(new Error("Network down"))
      .mockImplementation(async (input: RequestInfo | URL) =>
        new Response(JSON.stringify(responseFor(String(input), events)), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    renderExplorer();
    const alert = await screen.findByRole("alert", {}, { timeout: 3000 });
    expect(alert).toHaveTextContent("Celestial events could not be loaded");
    expect(alert).toHaveTextContent("Network down");
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(await screen.findByTestId("upcoming-events-list", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getAllByTestId("event-card").length).toBeGreaterThanOrEqual(2);
  });
});
