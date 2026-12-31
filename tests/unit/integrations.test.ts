import { describe, expect, it, vi } from "vitest";
import {
  APOD_ARCHIVE_START,
  APOD_MIN_DATE,
  ApodPayloadError,
  apodApiUrl,
  apodDateForBirthday,
  apodDateLabel,
  htmlToPlainText,
  isSafeMediaUrl,
  isValidIsoDate,
  normalizeApodPayload,
  parseCachedApod,
  todayIsoDate,
  validateApodDate,
} from "@/lib/apod";
import { APOD_PROVIDER_ERROR, getApodForDate } from "@/lib/apod-service";
import { buildOpenMeteoUrl, cloudCoverHint, describeWeatherCode, fetchWeather, OPEN_METEO_ATTRIBUTION } from "@/lib/environment/weather";
import { resolveLightPollution, UNAVAILABLE_LIGHT_POLLUTION_PROVIDER } from "@/lib/environment/light-pollution";
import {
  coordinateLabel,
  isFiniteLatitude,
  isFiniteLongitude,
  labelFromNominatim,
  NOMINATIM_ATTRIBUTION,
  normalizeNominatimItem,
  timezoneForCoordinates,
} from "@/lib/geocoding";

describe("APOD date validation", () => {
  const now = new Date("2027-03-15T12:00:00Z");

  it("documents the archive start (16 June 1995) as the earliest allowed date", () => {
    expect(APOD_ARCHIVE_START).toBe("1995-06-16");
    expect(APOD_MIN_DATE).toBe("1995-06-16");
    expect(validateApodDate("1995-06-16", now)).toEqual({ ok: true, date: "1995-06-16" });
    expect(validateApodDate("1995-06-15", now)).toMatchObject({ ok: false, reason: "before_archive" });
    expect(validateApodDate("1994-01-01", now)).toMatchObject({ ok: false, reason: "before_archive" });
  });

  it("rejects missing, malformed, future and impossible dates", () => {
    expect(validateApodDate("", now)).toMatchObject({ ok: false, reason: "missing" });
    expect(validateApodDate(null, now)).toMatchObject({ ok: false, reason: "missing" });
    expect(validateApodDate("2027-3-5", now)).toMatchObject({ ok: false, reason: "invalid" });
    expect(validateApodDate("2027-02-30", now)).toMatchObject({ ok: false, reason: "invalid" });
    expect(validateApodDate("not-a-date", now)).toMatchObject({ ok: false, reason: "invalid" });
    expect(validateApodDate("2027-03-16", now)).toMatchObject({ ok: false, reason: "future" });
    expect(validateApodDate("2027-03-15", now)).toEqual({ ok: true, date: "2027-03-15" });
  });

  it("gives friendly, actionable messages", () => {
    const before = validateApodDate("1990-12-10", now);
    expect(before.ok).toBe(false);
    if (!before.ok) {
      expect(before.message).toMatch(/16 June 1995/);
      expect(before.message).toContain("1995-06-16");
    }
    const future = validateApodDate("2030-01-01", now);
    if (!future.ok) expect(future.message).toMatch(/future/i);
  });

  it("handles birthdays before the archive gracefully via apodDateForBirthday", () => {
    // A 1980s birthday has no APOD — the validation explains why instead of throwing.
    const old = apodDateForBirthday("1985-07-20", now);
    expect(old.ok).toBe(false);
    if (!old.ok) expect(old.reason).toBe("before_archive");
    expect(apodDateForBirthday("1998-04-12", now)).toEqual({ ok: true, date: "1998-04-12" });
  });

  it("validates ISO dates and computes today's UTC date", () => {
    expect(isValidIsoDate("2024-02-29")).toBe(true);
    expect(isValidIsoDate("2023-02-29")).toBe(false);
    expect(isValidIsoDate("2024-2-9")).toBe(false);
    expect(todayIsoDate(new Date("2027-03-15T23:59:59Z"))).toBe("2027-03-15");
  });

  it("never describes the APOD date as a capture date — it is a publication date", () => {
    const label = apodDateLabel("2024-02-29");
    expect(label).toBe("Published for 2024-02-29");
    expect(label).not.toMatch(/captur|taken|shot|photograph(ed)? on/i);
  });
});

describe("APOD payload normalisation", () => {
  it("builds the new science.nasa.gov APOD endpoint URL from a YYMMDD path segment", () => {
    expect(apodApiUrl("2026-12-30")).toBe("https://science.nasa.gov/wp-json/wp/v2/apod-basic/261230");
    expect(apodApiUrl("1995-06-16")).toBe("https://science.nasa.gov/wp-json/wp/v2/apod-basic/950616");
  });

  it("converts the new endpoint's HTML explanation and credits to plain text", () => {
    expect(htmlToPlainText('<strong>Explanation:</strong> A <a href="x">link</a> &amp; more<br>Next</p>')).toBe(
      "Explanation: A link & more\nNext",
    );
  });

  it("normalises a new science.nasa.gov image entry (article url + asset hdurl + HTML fields)", () => {
    const payload = normalizeApodPayload(
      {
        date: "2027-03-15",
        post_id: 1249212,
        title: "A Nebula",
        permalink: "https://science.nasa.gov/image-article/apod-2027-march-15-a-nebula/",
        explanation:
          '<strong>Explanation:</strong> Long <a href="https://example.com">explanation</a> &amp; detail.',
        media_type: "image",
        url: "https://science.nasa.gov/image-article/apod-2027-march-15-a-nebula/",
        hdurl: "https://assets.science.nasa.gov/content/dam/science/cds/apod/apod/2027/nebulae.jpg",
        copyright: '  <a href="https://example.com">Jane Doe</a>  ',
        credit: "NASA",
      },
      "2027-03-15",
    );
    expect(payload).toMatchObject({
      date: "2027-03-15",
      title: "A Nebula",
      explanation: "Long explanation & detail.",
      mediaKind: "image",
      mediaType: "image",
      url: "https://assets.science.nasa.gov/content/dam/science/cds/apod/apod/2027/nebulae.jpg",
      hdUrl: "https://assets.science.nasa.gov/content/dam/science/cds/apod/apod/2027/nebulae.jpg",
      thumbnailUrl: null,
      copyright: "Jane Doe",
      sourceUrl: "https://science.nasa.gov/image-article/apod-2027-march-15-a-nebula/",
      sourceName: "NASA Astronomy Picture of the Day",
    });
  });

  it("handles new video entries, linking to the article and never exposing hdurl for video", () => {
    const video = normalizeApodPayload(
      {
        date: "2027-03-14",
        title: "A Video",
        permalink: "https://science.nasa.gov/image-article/apod-2027-march-14-a-video/",
        explanation: "Moving pictures.",
        media_type: "video",
        url: "https://science.nasa.gov/image-article/apod-2027-march-14-a-video/",
        hdurl: "https://assets.science.nasa.gov/ignored.jpg",
      },
      "2027-03-14",
    );
    expect(video.mediaKind).toBe("video");
    expect(video.url).toBe("https://science.nasa.gov/image-article/apod-2027-march-14-a-video/");
    expect(video.thumbnailUrl).toBeNull();
    expect(video.hdUrl).toBeNull();
    expect(video.copyright).toBeNull();
    expect(video.sourceUrl).toBe("https://science.nasa.gov/image-article/apod-2027-march-14-a-video/");
  });

  it("still normalises legacy api.nasa.gov-shaped entries for compatibility", () => {
    const payload = normalizeApodPayload(
      {
        date: "2027-03-13",
        title: "Legacy Shape",
        explanation: "Old payload.",
        media_type: "image",
        url: "https://apod.nasa.gov/apod/image/legacy.jpg",
        hdurl: "https://apod.nasa.gov/apod/image/legacy_hd.jpg",
      },
      "2027-03-13",
    );
    expect(payload.url).toBe("https://apod.nasa.gov/apod/image/legacy.jpg");
    expect(payload.hdUrl).toBe("https://apod.nasa.gov/apod/image/legacy_hd.jpg");
    expect(payload.sourceUrl).toBe("https://apod.nasa.gov/apod/ap270313.html");
  });

  it("classifies unknown media types as `other` and falls back to the requested date when NASA omits it", () => {
    const other = normalizeApodPayload(
      {
        title: "Interactive",
        permalink: "https://science.nasa.gov/astronomy-picture-of-the-day/",
        explanation: "Something else.",
        media_type: "other",
        url: "https://science.nasa.gov/astronomy-picture-of-the-day/",
      },
      "2020-01-02",
    );
    expect(other.mediaKind).toBe("other");
    expect(other.date).toBe("2020-01-02");
    expect(other.sourceUrl).toBe("https://science.nasa.gov/astronomy-picture-of-the-day/");
  });

  it("throws ApodPayloadError on malformed responses", () => {
    expect(() => normalizeApodPayload(null, "2027-01-01")).toThrow(ApodPayloadError);
    expect(() => normalizeApodPayload({ title: "Only a title" }, "2027-01-01")).toThrow(ApodPayloadError);
    expect(() => normalizeApodPayload({ title: "x", explanation: "y", media_type: "image" }, "2027-01-01")).not.toThrow();
  });

  it("round-trips through the cache parser and rejects corrupt entries", () => {
    const payload = normalizeApodPayload(
      { date: "2027-03-15", title: "T", explanation: "E", media_type: "image", url: "https://example.com/a.jpg" },
      "2027-03-15",
    );
    expect(parseCachedApod(JSON.parse(JSON.stringify(payload)))).toEqual(payload);
    expect(parseCachedApod(null)).toBeNull();
    expect(parseCachedApod({ date: "2027-03-15", title: "T" })).toBeNull();
    expect(parseCachedApod({ ...payload, mediaKind: "hologram" })).toBeNull();
  });

  it("only accepts http(s) media URLs", () => {
    expect(isSafeMediaUrl("https://apod.nasa.gov/x.jpg")).toBe(true);
    expect(isSafeMediaUrl("http://example.com/x.jpg")).toBe(true);
    expect(isSafeMediaUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeMediaUrl("data:image/png;base64,AAAA")).toBe(false);
    expect(isSafeMediaUrl("")).toBe(false);
    expect(isSafeMediaUrl(null)).toBe(false);
    expect(isSafeMediaUrl("not a url")).toBe(false);
  });
});

describe("APOD service caching and graceful fallback", () => {
  const now = new Date("2027-03-15T12:00:00Z");

  function makeCache(initial: Record<string, unknown> = {}) {
    const store = new Map<string, unknown>(Object.entries(initial));
    return {
      store,
      getApodCache: vi.fn(async (date: string) => store.get(date) ?? null),
      setApodCache: vi.fn(async (date: string, payload: unknown) => {
        store.set(date, payload);
      }),
    };
  }

  function payloadFor(date: string, title = "A picture") {
    return normalizeApodPayload(
      {
        date,
        title,
        explanation: "An explanation.",
        media_type: "image",
        url: "https://apod.nasa.gov/apod/image/example.jpg",
      },
      date,
    );
  }

  it("serves an exact cached date without calling NASA", async () => {
    const cached = payloadFor("2027-03-15", "Cached today");
    const backend = makeCache({ "2027-03-15": cached });
    const fetchImpl = vi.fn();
    const result = await getApodForDate("2027-03-15", backend, { fetchImpl, now });
    expect(result).toMatchObject({ ok: true, cached: true, archiveStart: APOD_ARCHIVE_START });
    if (result.ok) expect(result.payload).toEqual(cached);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("retries a transient 5xx once, then normalises and caches the response from the new endpoint", async () => {
    const backend = makeCache();
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response("busy", { status: 503 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            date: "2027-03-15",
            post_id: 42,
            title: "Recovered",
            permalink: "https://science.nasa.gov/image-article/apod-2027-march-15-recovered/",
            explanation: "<strong>Explanation:</strong> It worked on the retry.",
            media_type: "image",
            url: "https://science.nasa.gov/image-article/apod-2027-march-15-recovered/",
            hdurl: "https://assets.science.nasa.gov/content/dam/science/cds/apod/recovered.jpg",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
    const result = await getApodForDate("2027-03-15", backend, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      now,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://science.nasa.gov/wp-json/wp/v2/apod-basic/270315",
      expect.objectContaining({
        headers: expect.objectContaining({ Accept: "application/json" }),
      }),
    );
    const requestUrl = String((fetchImpl.mock.calls[0] as unknown[])[0]);
    expect(requestUrl).not.toMatch(/api_key|api\.nasa\.gov/);
    expect(result).toMatchObject({ ok: true, cached: false });
    if (result.ok) {
      expect(result.payload.title).toBe("Recovered");
      expect(result.payload.explanation).toBe("It worked on the retry.");
      expect(result.payload.url).toBe("https://assets.science.nasa.gov/content/dam/science/cds/apod/recovered.jpg");
    }
    expect(backend.setApodCache).toHaveBeenCalledWith("2027-03-15", expect.objectContaining({ date: "2027-03-15" }));
  });

  it("falls back to a nearby cached picture without relabelling its real date", async () => {
    const nearby = payloadFor("2027-03-14", "Yesterday");
    const backend = makeCache({ "2027-03-14": nearby });
    const fetchImpl = vi.fn(async () => {
      throw new Error("network down");
    });
    const result = await getApodForDate("2027-03-15", backend, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      now,
    });
    expect(result).toMatchObject({ ok: true, cached: true });
    if (result.ok) {
      expect(result.payload.date).toBe("2027-03-14");
      expect(result.payload.title).toBe("Yesterday");
    }
    // Never store a different date's picture under the requested date.
    expect(backend.setApodCache).not.toHaveBeenCalled();
  });

  it("returns friendly non-blaming errors when NASA fails and no cached fallback exists", async () => {
    const backend = makeCache();
    const failing = vi.fn(async () => new Response("unavailable", { status: 503 }));
    const provider = await getApodForDate("2027-03-15", backend, {
      fetchImpl: failing as unknown as typeof fetch,
      now,
    });
    expect(provider).toEqual({ ok: false, code: "provider", error: APOD_PROVIDER_ERROR });
    expect(APOD_PROVIDER_ERROR).toMatch(/not responding right now/i);
    expect(APOD_PROVIDER_ERROR).toMatch(/open NASA's APOD website/i);

    const limited = await getApodForDate("2027-03-15", backend, {
      fetchImpl: vi.fn(async () => new Response("slow down", { status: 429 })) as unknown as typeof fetch,
      now,
    });
    expect(limited).toMatchObject({ ok: false, code: "rate_limited" });
    if (!limited.ok) {
      expect(limited.error).toMatch(/rate-limited/i);
      expect(limited.error).toMatch(/try again in a little while/i);
    }
  });
});

describe("weather (Open-Meteo adapter)", () => {
  it("builds a parameterised Open-Meteo URL with daily/hourly fields and auto time zone", () => {
    const url = new URL(buildOpenMeteoUrl(51.5072, -0.1276));
    expect(url.origin + url.pathname).toBe("https://api.open-meteo.com/v1/forecast");
    expect(url.searchParams.get("latitude")).toBe("51.5072");
    expect(url.searchParams.get("longitude")).toBe("-0.1276");
    expect(url.searchParams.get("timezone")).toBe("auto");
    expect(url.searchParams.get("forecast_days")).toBe("2");
    expect(url.searchParams.get("current")).toContain("cloud_cover");
    expect(url.searchParams.get("hourly")).toContain("cloud_cover");
    expect(OPEN_METEO_ATTRIBUTION).toMatch(/Open-Meteo\.com/);
  });

  it("describes WMO weather codes and unknown/missing codes", () => {
    expect(describeWeatherCode(0)).toBe("Clear sky");
    expect(describeWeatherCode(2)).toBe("Partly cloudy");
    expect(describeWeatherCode(95)).toBe("Thunderstorm");
    expect(describeWeatherCode(123)).toBe("Weather code 123");
    expect(describeWeatherCode(null)).toBe("Conditions reported");
  });

  it("gives a transparent cloud-cover hint", () => {
    expect(cloudCoverHint(0)).toMatchObject({ level: "good" });
    expect(cloudCoverHint(25)).toMatchObject({ level: "good" });
    expect(cloudCoverHint(26)).toMatchObject({ level: "marginal" });
    expect(cloudCoverHint(60)).toMatchObject({ level: "marginal" });
    expect(cloudCoverHint(61)).toMatchObject({ level: "poor" });
    expect(cloudCoverHint(null)).toMatchObject({ level: "unknown" });
  });

  it("maps a valid Open-Meteo response, converts visibility metres → km and slices the next 24 hours", async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(
        JSON.stringify({
          latitude: 51.5,
          longitude: -0.13,
          timezone: "Europe/London",
          current: {
            time: "2027-01-15T22:00",
            temperature_2m: 4.2,
            relative_humidity_2m: 81,
            cloud_cover: 20,
            visibility: 24000,
            wind_speed_10m: 11.5,
            weather_code: 1,
          },
          hourly: {
            time: [
              "2027-01-15T21:00",
              "2027-01-15T22:00",
              "2027-01-15T23:00",
              "2027-01-16T00:00",
            ],
            cloud_cover: [50, 20, 10, 5],
            visibility: [20000, 24000, 30000, null],
            temperature_2m: [4.5, 4.2, 3.8, 3.5],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    const result = await fetchWeather(51.5072, -0.1276, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      now: new Date("2027-01-15T21:40:00Z"),
    });
    expect(result.available).toBe(true);
    if (result.available) {
      expect(result.source).toBe("Open-Meteo");
      expect(result.attribution).toBe(OPEN_METEO_ATTRIBUTION);
      expect(result.timezone).toBe("Europe/London");
      expect(result.current).toMatchObject({
        temperatureC: 4.2,
        humidityPercent: 81,
        cloudCoverPercent: 20,
        visibilityKm: 24,
        windSpeedKmh: 11.5,
        description: "Mainly clear",
      });
      // now = 21:40Z → the slice starts at the 21:00 entry (payload times are local wall-clock strings).
      expect(result.hourly[0].time).toBe("2027-01-15T21:00");
      expect(result.hourly).toHaveLength(4);
      expect(result.hourly[3].visibilityKm).toBeNull();
    }
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("never throws: HTTP errors, malformed payloads and network failures become unavailable", async () => {
    const http500 = vi.fn(async () => new Response("nope", { status: 500 }));
    const a = await fetchWeather(10, 10, { fetchImpl: http500 as unknown as typeof fetch });
    expect(a).toMatchObject({ available: false });

    const bad = vi.fn(async () => new Response(JSON.stringify({ foo: "bar" }), { status: 200 }));
    const b = await fetchWeather(10, 10, { fetchImpl: bad as unknown as typeof fetch });
    expect(b).toMatchObject({ available: false });

    const boom = vi.fn(async () => {
      throw new Error("offline");
    });
    const c = await fetchWeather(10, 10, { fetchImpl: boom as unknown as typeof fetch });
    expect(c).toEqual({ available: false, reason: "Open-Meteo could not be reached." });
  });
});

describe("light pollution", () => {
  it("ships no dataset and says so instead of guessing", async () => {
    expect(await UNAVAILABLE_LIGHT_POLLUTION_PROVIDER.estimate(51.5, -0.1)).toBeNull();
    const unknown = await resolveLightPollution(51.5, -0.1);
    expect(unknown).toMatchObject({ available: false, needsUserEstimate: true });
    if (!unknown.available) expect(unknown.reason).toMatch(/No light-pollution dataset is bundled/);
  });

  it("uses the user's self-reported Bortle class when no dataset exists", async () => {
    const user = await resolveLightPollution(51.5, -0.1, { userBortle: 6 });
    expect(user).toMatchObject({ available: true, bortle: 6, source: "user", nelm: 5.3 });
    if (user.available) expect(user.note).toMatch(/Self-reported/);
    // Invalid Bortle values are ignored rather than trusted.
    expect(await resolveLightPollution(51.5, -0.1, { userBortle: 12 })).toMatchObject({ available: false });
    expect(await resolveLightPollution(51.5, -0.1, { userBortle: 2.5 })).toMatchObject({ available: false });
  });

  it("prefers a dataset provider when one is supplied and falls back if it fails", async () => {
    const provider = {
      id: "test",
      displayName: "Test Atlas",
      estimate: async () => ({ bortle: 4, source: "dataset" as const, label: "Bortle 4 — Rural/suburban transition", nelm: 6.3 }),
    };
    const fromDataset = await resolveLightPollution(51.5, -0.1, { userBortle: 8, provider });
    expect(fromDataset).toMatchObject({ available: true, bortle: 4, source: "dataset" });
    if (fromDataset.available) expect(fromDataset.note).toContain("Test Atlas");

    const failing = {
      id: "broken",
      displayName: "Broken",
      estimate: async () => {
        throw new Error("down");
      },
    };
    expect(await resolveLightPollution(51.5, -0.1, { userBortle: 8, provider: failing })).toMatchObject({
      available: true,
      source: "user",
      bortle: 8,
    });
  });
});

describe("geocoding helpers", () => {
  it("validates coordinates", () => {
    expect(isFiniteLatitude(0)).toBe(true);
    expect(isFiniteLatitude(90)).toBe(true);
    expect(isFiniteLatitude(90.1)).toBe(false);
    expect(isFiniteLatitude(Number.NaN)).toBe(false);
    expect(isFiniteLongitude(-180)).toBe(true);
    expect(isFiniteLongitude(180.1)).toBe(false);
    expect(isFiniteLongitude(Number.POSITIVE_INFINITY)).toBe(false);
  });

  it("derives IANA time zones from coordinates", () => {
    expect(timezoneForCoordinates(51.5072, -0.1276)).toBe("Europe/London");
    expect(timezoneForCoordinates(35.6762, 139.6503)).toBe("Asia/Tokyo");
    expect(timezoneForCoordinates(-33.8688, 151.2093)).toBe("Australia/Sydney");
    expect(timezoneForCoordinates(40.7128, -74.006)).toBe("America/New_York");
    expect(timezoneForCoordinates(28.6139, 77.209)).toBe("Asia/Kolkata");
    // Invalid input never throws.
    expect(typeof timezoneForCoordinates(999, 999)).toBe("string");
    expect(coordinateLabel(51.5072, -0.1276)).toBe("51.51°N, 0.13°W");
    expect(coordinateLabel(-33.8688, 151.2093)).toBe("33.87°S, 151.21°E");
  });

  it("normalises Nominatim search results into place results", () => {
    const place = normalizeNominatimItem({
      lat: "51.5074456",
      lon: "-0.1277653",
      display_name: "London, Greater London, England, United Kingdom",
      name: "London",
      address: { city: "London", state: "England", country: "United Kingdom", country_code: "gb" },
    });
    expect(place).toEqual({
      label: "London, England, United Kingdom",
      name: "London",
      latitude: 51.5074,
      longitude: -0.1278,
      timezone: "Europe/London",
      country: "United Kingdom",
    });

    const town = labelFromNominatim({
      lat: "53.1",
      lon: "-2.1",
      display_name: "Somewhere",
      address: { town: "Leek", state: "England", country: "United Kingdom" },
    });
    expect(town.label).toBe("Leek, England, United Kingdom");
    expect(town.name).toBe("Leek");

    const fallback = labelFromNominatim({ lat: "0", lon: "0", display_name: "Null Island, Atlantic" });
    expect(fallback.name).toBe("Null Island");
    expect(fallback.label).toBe("Null Island");
    expect(fallback.country).toBeNull();

    // Out-of-range coordinates are rejected.
    expect(normalizeNominatimItem({ lat: "123", lon: "0", display_name: "Bad" })).toBeNull();
    expect(normalizeNominatimItem({ lat: "abc", lon: "0", display_name: "Bad" })).toBeNull();
    expect(NOMINATIM_ATTRIBUTION).toMatch(/OpenStreetMap/);
  });
});
