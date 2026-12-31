// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/location/actions", () => ({
  saveProfileLocation: vi.fn(async () => ({ ok: true, persisted: true })),
}));

import { LocationDialog } from "@/features/location/location-dialog";
import { LocationProvider, useLocation } from "@/features/location/location-provider";

const MANCHESTER = {
  label: "Manchester, England, United Kingdom",
  name: "Manchester",
  latitude: 53.4794,
  longitude: -2.2453,
  timezone: "Europe/London",
  country: "United Kingdom",
};

function Probe() {
  const { location, hydrated } = useLocation();
  return (
    <p data-testid="probe-location">
      {hydrated ? `${location.label}|${location.timezone}|${location.source}|${location.latitude}` : "hydrating"}
    </p>
  );
}

function renderDialog(initialTab: "gps" | "search" = "search") {
  const onOpenChange = vi.fn();
  const onLocated = vi.fn();
  render(
    <LocationProvider initialProfileLocation={null} signedIn={false}>
      <Probe />
      <LocationDialog open onOpenChange={onOpenChange} onLocated={onLocated} initialTab={initialTab} />
    </LocationProvider>,
  );
  return { onOpenChange, onLocated };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("LocationDialog", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("shows the default location in the dialog and probes the hydrated provider state", async () => {
    renderDialog("search");
    await waitFor(() => expect(screen.getByTestId("probe-location")).toHaveTextContent("London (default location)|Europe/London|default|51.5072"));
    expect(screen.getByTestId("location-dialog-current")).toHaveTextContent("London (default location)");
    expect(screen.getByText(/Type at least two letters/)).toBeInTheDocument();
  });

  it("shows a helpful message when device location permission is denied and lets the visitor switch to city search", async () => {
    const denied = {
      code: 1,
      PERMISSION_DENIED: 1,
      POSITION_UNAVAILABLE: 2,
      TIMEOUT: 3,
      message: "denied",
    } as unknown as GeolocationPositionError;
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition: (_ok: PositionCallback, error: PositionErrorCallback) => error(denied) },
    });
    renderDialog("gps");
    fireEvent.click(screen.getByTestId("location-use-gps"));
    const alert = await screen.findByTestId("location-gps-error");
    expect(alert).toHaveTextContent("Location permission was denied. You can still search for a city or town below.");
    fireEvent.click(screen.getByRole("button", { name: /Search for a city instead/ }));
    await waitFor(() => expect(screen.getByTestId("location-search-input")).toBeInTheDocument());
  });

  it("reports when the device does not support geolocation", async () => {
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: undefined });
    renderDialog("gps");
    fireEvent.click(screen.getByTestId("location-use-gps"));
    expect(await screen.findByTestId("location-gps-error")).toHaveTextContent(
      "This browser does not support location access. Search for a city or town instead.",
    );
  });

  it("searches for a city, applies the selected place and closes the dialog", async () => {
    vi.mocked(fetch).mockImplementation(async () =>
      jsonResponse({
        mode: "search",
        results: [MANCHESTER],
        attribution: "Search by OpenStreetMap Nominatim",
      }),
    );
    const { onOpenChange, onLocated } = renderDialog("search");
    const input = screen.getByTestId("location-search-input");
    fireEvent.change(input, { target: { value: "Manchester" } });

    const results = await screen.findByTestId("location-search-results", {}, { timeout: 3000 });
    expect(results).toHaveTextContent("Manchester");
    expect(vi.mocked(fetch)).toHaveBeenCalledWith(
      "/api/geocode?q=Manchester",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );

    fireEvent.click(screen.getByRole("button", { name: /Manchester/ }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(onLocated).toHaveBeenCalledWith(
      expect.objectContaining({
        label: MANCHESTER.label,
        latitude: MANCHESTER.latitude,
        longitude: MANCHESTER.longitude,
        timezone: "Europe/London",
        source: "manual",
      }),
    );
    expect(screen.getByTestId("probe-location")).toHaveTextContent(
      "Manchester, England, United Kingdom|Europe/London|manual|53.4794",
    );
  });

  it("shows an empty-result message and a retryable error state", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        jsonResponse({ mode: "search", results: [], attribution: "Search by OpenStreetMap Nominatim" }),
      )
      .mockResolvedValueOnce(jsonResponse({ error: "Place search is unavailable right now." }, 503))
      .mockResolvedValueOnce(
        jsonResponse({
          mode: "search",
          results: [{ ...MANCHESTER, name: "Kyoto", label: "Kyoto, Japan" }],
          attribution: "Search by OpenStreetMap Nominatim",
        }),
      );

    renderDialog("search");
    const input = screen.getByTestId("location-search-input");
    fireEvent.change(input, { target: { value: "Nowhere" } });
    expect(await screen.findByText(/No places matched/, {}, { timeout: 3000 })).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "Kyoto" } });
    const alert = await screen.findByRole("alert", {}, { timeout: 3000 });
    expect(alert).toHaveTextContent("Place search is unavailable right now.");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Kyoto", {}, { timeout: 3000 })).toBeInTheDocument();
  });
});
