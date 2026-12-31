"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/class-names";
import type { SkyEvent } from "@/lib/events/types";
import { calendarCells, dayLabel, eventLocalDate, groupEventsByLocalDate, monthLabel } from "../format";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * Monthly calendar (Monday first) with event dots per local day. Selecting a day lists its
 * events below the grid. Days outside the month are empty placeholder cells.
 */
export function MonthCalendar({
  year,
  month,
  timezone,
  events,
  selectedDate,
  todayDate,
  onSelectDate,
  onMonthChange,
  renderEvent,
  idPrefix,
}: {
  year: number;
  month: number;
  timezone: string;
  /** Events already filtered by category/saved; grouped into local days for dot markers. */
  events: readonly SkyEvent[];
  selectedDate: string;
  todayDate: string;
  onSelectDate: (dateISO: string) => void;
  onMonthChange: (delta: number) => void;
  renderEvent: (event: SkyEvent) => React.ReactNode;
  idPrefix: string;
}) {
  const cells = calendarCells(year, month);
  const byDate = groupEventsByLocalDate(events, timezone);
  const selectedEvents = byDate.get(selectedDate) ?? [];
  const monthPrefix = `${year}-${String(month).padStart(2, "0")}`;
  const visibleCount = events.filter((event) => eventLocalDate(event, timezone).startsWith(monthPrefix)).length;

  return (
    <section
      className="cream-edge rounded-2xl bg-surface/60 p-4 sm:p-5"
      aria-labelledby={`${idPrefix}-calendar-heading`}
      data-testid="month-calendar"
      data-month={monthPrefix}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id={`${idPrefix}-calendar-heading`}
            className="mt-1 font-display text-xl font-semibold text-ink"
            data-testid="calendar-month-label"
          >
            {monthLabel(year, month)}
          </h2>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onMonthChange(-1)}
            aria-label="Previous month"
            data-testid="calendar-prev-month"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onSelectDate(todayDate)}
            data-testid="calendar-today"
            className="text-ink-2 hover:text-ink"
          >
            Today
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onMonthChange(1)}
            aria-label="Next month"
            data-testid="calendar-next-month"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((day) => (
          <div key={day} className="pb-1 text-xs font-medium text-muted" aria-hidden="true">
            {day.slice(0, 2)}
          </div>
        ))}
        {cells.map((dateISO, index) => {
          if (!dateISO) return <div key={`pad-${index}`} aria-hidden="true" className="aspect-square rounded-lg" />;
          const dayEvents = byDate.get(dateISO) ?? [];
          const selected = dateISO === selectedDate;
          const isToday = dateISO === todayDate;
          const dayNumber = Number(dateISO.slice(8, 10));
          return (
            <button
              key={dateISO}
              type="button"
              onClick={() => onSelectDate(dateISO)}
              aria-pressed={selected}
              aria-label={`${dayLabel(dateISO)}${isToday ? "(today)" : ""}, ${dayEvents.length} event${dayEvents.length === 1 ? "" : "s"}`}
              data-testid={`calendar-day-${dateISO}`}
              data-selected={selected ? "true" : "false"}
              data-has-events={dayEvents.length > 0 ? "true" : "false"}
              className={cn(
                "relative flex aspect-square min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-cyan",
                selected
                  ? "bg-cyan/20 text-ink"
                  : dayEvents.length > 0
                    ? "bg-abyss/70 text-ink hover:bg-white/[0.07]"
                    : "text-ink-2 hover:bg-white/[0.04]",
                isToday && !selected && "text-starlight",
              )}
            >
              <span>{dayNumber}</span>
              <span className="flex h-1.5 items-center justify-center gap-0.5" aria-hidden="true">
                {dayEvents.slice(0, 3).map((event) => (
                  <span key={event.key} className="block size-1.5 rounded-full bg-starlight" />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 pt-3 text-xs text-muted">
        <span>
          {visibleCount} event{visibleCount === 1 ? "" : "s"} in {monthLabel(year, month)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="block size-1.5 rounded-full bg-starlight" /> Event day
        </span>
      </div>

      <div className="mt-4" aria-live="polite">
        <h3 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
          <CalendarDays className="size-4 text-cyan" aria-hidden="true" />
          {dayLabel(selectedDate)}
        </h3>
        {selectedEvents.length > 0 ? (
          <ul className="mt-3 grid gap-2.5" data-testid="calendar-day-events">
            {selectedEvents.map((event) => (
              <li key={event.key}>{renderEvent(event)}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 rounded-xl px-3.5 py-4 text-sm text-muted" data-testid="calendar-day-empty">
            No matching events on this day. Highlights are marked with a dot.
          </p>
        )}
      </div>
    </section>
  );
}
