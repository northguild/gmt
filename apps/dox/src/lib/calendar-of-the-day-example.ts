/**
 * The server's drawing of the calendar of the day, made once at build: a true example for a fixed
 * date, and the widest text every calendar writes, which the figure's slots reserve. A build-time
 * module: it loads every calendar, so no browser script imports it.
 */
import { getDayOfYear } from "@northguild/gmt/plain/calculate";
import {
  calendarForDay,
  dayCalendars,
  loadWriter,
  type Writing,
} from "./calendar-of-the-day";
import type { DaySamples, DayView } from "./calendar-of-the-day-mount";

/** The date of the example. It is printed beside its answer, so it stays true. */
const EXAMPLE_DATE = "2026-12-28";

/** One date in each month, late in the month so the day has two digits. */
const SAMPLE_DATES = Array.from(
  { length: 12 },
  (_, i) => `2026-${String(i + 1).padStart(2, "0")}-28`,
);

const longest = (texts: readonly string[]): string =>
  texts.reduce((a, b) => (b.length > a.length ? b : a), "");

async function build(): Promise<{ view: DayView; samples: DaySamples }> {
  const { offered } = dayCalendars();
  const calendar = calendarForDay(
    getDayOfYear(EXAMPLE_DATE)!,
    EXAMPLE_DATE,
    offered,
  );
  const writers = new Map(
    await Promise.all(
      offered.map(async (c) => [c.id, await loadWriter(c)] as const),
    ),
  );
  const writings: Writing[][] = offered.map((c) =>
    SAMPLE_DATES.map(writers.get(c.id)!),
  );
  return {
    view: {
      date: EXAMPLE_DATE,
      calendar,
      writing: writers.get(calendar.id)!(EXAMPLE_DATE),
    },
    samples: {
      values: writings.map((of) => longest(of.map((w) => w.text ?? ""))),
      call: longest(writings.flat().map((w) => w.call)),
    },
  };
}

export const CALENDAR_OF_THE_DAY_EXAMPLE = await build();
