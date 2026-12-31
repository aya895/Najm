// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SKY_PLAY_INTERVAL_MS, SKY_SLIDER_STEP_MINUTES, useSkyTime } from "@/features/sky/use-sky-time";

describe("useSkyTime (time scrubber state)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-27T22:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("derives local time and snaps the 5-minute slider to the location's wall clock", () => {
    const { result } = renderHook(() => useSkyTime("Europe/London"));
    expect(result.current.local.timeHHMM).toBe("22:00");
    expect(result.current.local.dateISO).toBe("2026-12-27");
    expect(result.current.sliderMinutes).toBe(22 * 60);
    expect(result.current.playing).toBe(false);

    act(() => result.current.setMinutesOfDay(63));
    expect(result.current.local.timeHHMM).toBe("01:05");
    expect(result.current.sliderMinutes).toBe(65);

    // Slider snaps to the nearest 5-minute step.
    act(() => result.current.setMinutesOfDay(100));
    expect(result.current.local.timeHHMM).toBe("01:40");
    expect(result.current.sliderMinutes).toBe(100);
  });

  it("shifts by ±1 hour, steps minutes and changes date without losing the local time", () => {
    const { result } = renderHook(() => useSkyTime("Europe/London"));
    act(() => result.current.shiftHours(1));
    expect(result.current.local.timeHHMM).toBe("23:00");
    act(() => result.current.shiftHours(-2));
    expect(result.current.local.timeHHMM).toBe("21:00");
    act(() => result.current.stepMinutes(SKY_SLIDER_STEP_MINUTES));
    expect(result.current.local.timeHHMM).toBe("21:05");

    act(() => result.current.setDate("2027-01-15"));
    expect(result.current.local.dateISO).toBe("2027-01-15");
    expect(result.current.local.timeHHMM).toBe("21:05");
  });

  it("plays forward one 5-minute step per tick, pauses cleanly, and Now stops playback", () => {
    const { result } = renderHook(() => useSkyTime("UTC"));
    act(() => result.current.togglePlay());
    expect(result.current.playing).toBe(true);

    act(() => {
      vi.advanceTimersByTime(SKY_PLAY_INTERVAL_MS * 3);
    });
    expect(result.current.local.timeHHMM).toBe("22:15");

    act(() => result.current.togglePlay());
    expect(result.current.playing).toBe(false);
    act(() => {
      vi.advanceTimersByTime(SKY_PLAY_INTERVAL_MS * 3);
    });
    expect(result.current.local.timeHHMM).toBe("22:15");

    act(() => result.current.togglePlay());
    act(() => {
      vi.advanceTimersByTime(SKY_PLAY_INTERVAL_MS * 2);
    });
    expect(result.current.local.timeHHMM).toBe("22:25");

    vi.setSystemTime(new Date("2026-12-28T03:30:00Z"));
    act(() => result.current.setNow());
    expect(result.current.playing).toBe(false);
    expect(result.current.local.timeHHMM).toBe("03:30");
    expect(result.current.local.dateISO).toBe("2026-12-28");
  });

  it("doubles the playback step at 2× speed", () => {
    const { result } = renderHook(() => useSkyTime("UTC"));
    act(() => result.current.setSpeed(2));
    act(() => result.current.togglePlay());
    act(() => {
      vi.advanceTimersByTime(SKY_PLAY_INTERVAL_MS * 2);
    });
    expect(result.current.local.timeHHMM).toBe("22:20");
  });
});
