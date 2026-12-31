"use client";

import { CalendarDays, Minus, Pause, Play, Plus, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LocalDateTimeParts } from "@/lib/astronomy/time";
import { cn } from "@/lib/class-names";
import type { SkyPlaybackSpeed } from "../use-sky-time";

function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Bottom-centre time dock: play/pause (1×, 5-minute steps), −1 h / +1 h, a 24-hour slider in
 * 5-minute increments, a date picker and a Now button. All values are local to the location's
 * time zone; the slider shows its current wall-clock value as accessible text.
 */
export function TimeDock({
  local,
  sliderMinutes,
  playing,
  speed,
  timezone,
  onSliderChange,
  onShiftHours,
  onTogglePlay,
  onSpeedChange,
  onDateChange,
  onNow,
}: {
  local: LocalDateTimeParts;
  sliderMinutes: number;
  playing: boolean;
  speed: SkyPlaybackSpeed;
  timezone: string;
  onSliderChange: (minutes: number) => void;
  onShiftHours: (hours: number) => void;
  onTogglePlay: () => void;
  onSpeedChange: (speed: SkyPlaybackSpeed) => void;
  onDateChange: (dateISO: string) => void;
  onNow: () => void;
}) {
  const step = 5;
  const sliderId = "sky-time-slider";
  const dateId = "sky-date-picker";

  return (
    <div
      className="absolute bottom-[calc(3.5rem+0.65rem)] left-1/2 z-20 w-[min(calc(100%-1.5rem),760px)] -translate-x-1/2 rounded-2xl border border-cyan/35 bg-[#082230]/92 px-3 py-2.5 backdrop-blur-xl md:bottom-4 sm:px-4"
      role="group"
      aria-label="Sky time controls"
      data-testid="time-dock"
    >
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2 sm:justify-between">
        <div className="flex items-center gap-1.5">
          <Button
            variant={playing ? "primary" : "secondary"}
            size="sm"
            onClick={onTogglePlay}
            aria-label={playing ? "Pause time-lapse" : `Play time forward (${speed}×, 5-minute steps)`}
            aria-pressed={playing}
            data-testid="time-play"
            className="min-h-11 px-2.5 sm:min-h-9"
          >
            {playing ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
            <span className="font-mono text-[11px]">{playing ? "Pause" : `Play ${speed}×`}</span>
          </Button>
          <div
            role="group"
            aria-label="Playback speed"
            className="inline-flex items-center rounded-md border border-cyan/25 bg-[#0a2434] p-0.5"
          >
            {([1, 2] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => onSpeedChange(value)}
                aria-pressed={speed === value}
                aria-label={`${value}× playback speed`}
                data-testid={`time-speed-${value}x`}
                className={cn(
                  "min-h-10 rounded px-2 font-mono text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-cyan sm:min-h-8",
                  speed === value ? "bg-cyan/25 text-ink" : "text-muted hover:text-ink",
                )}
              >
                {value}×
              </button>
            ))}
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onShiftHours(-1)}
            aria-label="Go back 1 hour"
            data-testid="time-minus-1h"
            className="min-h-11 px-2.5 sm:min-h-9"
          >
            <Minus className="size-3.5" aria-hidden="true" />
            <span className="font-mono text-[11px]">1h</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onShiftHours(1)}
            aria-label="Go forward 1 hour"
            data-testid="time-plus-1h"
            className="min-h-11 px-2.5 sm:min-h-9"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span className="font-mono text-[11px]">1h</span>
          </Button>
        </div>

        <p
          className="order-first w-full text-center font-mono text-[11px] text-muted sm:order-none sm:w-auto"
          aria-live="off"
        >
          <span
            className="font-display text-base font-semibold tracking-[-0.01em] text-ink"
            data-testid="time-dock-time"
          >
            {local.timeLabel}
          </span>
          <span className="ml-2">{local.zoneAbbr}</span>
          <span className="ml-1.5 text-muted">· {timezone}</span>
        </p>

        <div className="flex items-center gap-1.5">
          <label htmlFor={dateId} className="sr-only">
            Sky date
          </label>
          <div className="relative">
            <CalendarDays
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-cyan"
              aria-hidden="true"
            />
            <input
              id={dateId}
              type="date"
              value={local.dateISO}
              min="1900-01-01"
              max="2100-12-31"
              onChange={(event) => onDateChange(event.target.value)}
              data-testid="time-date"
              className="field-input min-h-11 w-[9.5rem] py-1 pl-8 pr-2 font-mono text-xs sm:min-h-9"
              aria-label="Sky date"
            />
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onNow}
            data-testid="time-now"
            aria-label="Jump to the current date and time"
            className="min-h-11 px-2.5 sm:min-h-9"
          >
            <Radio className="size-3.5 text-cyan" aria-hidden="true" />
            Now
          </Button>
        </div>
      </div>

      <div className="mt-2 flex items-center gap-3">
        <label htmlFor={sliderId} className="sr-only">
          Local time of day (5-minute steps)
        </label>
        <span className="hidden w-10 shrink-0 text-right font-mono text-[10px] text-muted sm:block" aria-hidden="true">
          00:00
        </span>
        <input
          id={sliderId}
          type="range"
          min={0}
          max={1439}
          step={step}
          value={sliderMinutes}
          onChange={(event) => onSliderChange(Number(event.target.value))}
          aria-valuetext={`${formatMinutes(sliderMinutes)} local time (${timezone})`}
          data-testid="time-slider"
          className={cn(
            "h-11 w-full flex-1 cursor-pointer appearance-none bg-transparent focus-visible:outline-2 focus-visible:outline-cyan sm:h-6",
            "[&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-white/15",
            "[&::-webkit-slider-thumb]:mt-[-5px] [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-void [&::-webkit-slider-thumb]:bg-cyan",
            "[&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-white/15",
            "[&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-void [&::-moz-range-thumb]:bg-cyan",
          )}
        />
        <span className="hidden w-10 shrink-0 font-mono text-[10px] text-muted sm:block" aria-hidden="true">
          24:00
        </span>
      </div>
      <p className="mt-0.5 text-center text-[10px] leading-4 text-muted">
        Local time for your location · moves in 5-minute steps · play advances 5 minutes per tick at 1×, 10 at 2×
      </p>
    </div>
  );
}
