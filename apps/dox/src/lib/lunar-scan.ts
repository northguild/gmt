/**
 * The scan of lunar years and the comparison of two calendars' months. Pure: the scan asks the
 * readers it is given, and the slicer hands the main thread back after each year read, so a scan
 * never holds it for long. An aborted `signal` stops the scan before the next year read.
 *
 * `runsIn` puts month rows on a window of days, and `compareRuns` finds where two calendars
 * disagree on it. Both work in whole-day offsets from the window's first day; `compareRuns` makes
 * no library call of its own, and nothing here compares ISO strings with `<`.
 */
import { isLeapCode, type LunarReader, type MonthRow } from "./lunar-reader";
import type { LunarCalendarId } from "./lunar-calendars";

/** The thing that hands the thread back; `createSlicer()` is the page's, a test steps its own. */
interface Slicer {
  turn(): Promise<void>;
}

/** The months already read, by lunar year: each calendar's rows once its year was read. */
export type KnownLunarYears = Map<
  number,
  Partial<Record<LunarCalendarId, MonthRow[]>>
>;

/**
 * Reads `months(year)` of every reader for each year from `from` to `to`, one slicer turn per
 * year, into `known`. A calendar already read for a year is not read again, so a second scan of
 * the same years reads nothing. A scan stopped by `signal` returns with what it has read; read
 * `signal.aborted` to tell it from a complete one.
 */
export async function scanLunarYears(
  readers: readonly LunarReader[],
  window: { from: number; to: number },
  known: KnownLunarYears,
  slicer: Slicer,
  signal?: AbortSignal,
): Promise<void> {
  for (let year = window.from; year <= window.to; year += 1) {
    const read = known.get(year) ?? {};
    const missing = readers.filter((reader) => read[reader.id] === undefined);
    if (missing.length === 0) continue;
    if (signal?.aborted === true) return;
    for (const reader of missing) read[reader.id] = reader.months(year, []);
    known.set(year, read);
    await slicer.turn();
  }
}

/** The days a set of months is put on: `days` days from the ISO date `first`. */
export interface DayWindow {
  first: string;
  days: number;
}

/** One month on the window. `from` and `to` are clipped to it; `start` is where the month began. */
export interface MonthRun {
  code: string;
  year: number;
  /** The first and last day of the month inside the window, as offsets from the window's first day. */
  from: number;
  to: number;
  /** The offset of the month's own first day: below 0 where it began before the window. */
  start: number;
  startsBefore: boolean;
  /** The first month of its year, leap or not: it starts on the calendar's New Year. */
  startsYear: boolean;
}

/**
 * The months that fall in a window, in the order given. `diff(a, b)` is the whole days from `a`
 * to `b`, `null` where the library gives none; a month without a length or a start is left out.
 */
export function runsIn(
  rows: readonly MonthRow[],
  window: DayWindow,
  diff: (from: string, to: string) => number | null,
): MonthRun[] {
  const runs: MonthRun[] = [];
  for (const row of rows) {
    if (row.days === null) continue;
    const start = diff(window.first, row.first);
    if (start === null) continue;
    const from = Math.max(start, 0);
    const to = Math.min(start + row.days - 1, window.days - 1);
    if (from > to) continue;
    runs.push({
      code: row.code,
      year: row.year,
      from,
      to,
      start,
      startsBefore: start < 0,
      startsYear: row.startsYear,
    });
  }
  return runs;
}

/** One calendar's reading of a day. */
interface DayReading {
  year: number;
  code: string;
  day: number;
}

/** A stretch of days where the two calendars read differently; both readings are at its first day. */
export interface Stretch {
  from: number;
  to: number;
  a: DayReading;
  b: DayReading;
}

/** What differs over the window: the New Year, the leap months, or any day at all. */
export interface Kinds {
  /** The days the first month starts on are not the same. */
  newYear: boolean;
  /** The leap month codes are not the same. */
  leap: boolean;
  /** At least one day reads differently. */
  month: boolean;
}

/** The day number a calendar writes on the day `offset` days into the window, inside `run`. */
export type DayAt = (run: MonthRun, offset: number) => number;

/** The number of a calendar whose months count their days from 1, skipping none. */
const countedDay: DayAt = (run, offset) => offset - run.start + 1;

const reading = (run: MonthRun, offset: number, dayAt: DayAt): DayReading => ({
  year: run.year,
  code: run.code,
  day: dayAt(run, offset),
});

const differs = (a: DayReading, b: DayReading) =>
  a.year !== b.year || a.code !== b.code || a.day !== b.day;

/** The offsets a calendar's years start on, inside the window, in order. */
const newYearStarts = (runs: readonly MonthRun[]) =>
  runs.filter((r) => r.startsYear && !r.startsBefore).map((r) => r.start);

/** The leap months a calendar has in the window, as year and code, in order. */
const leapCodes = (runs: readonly MonthRun[]) =>
  runs.filter((r) => isLeapCode(r.code)).map((r) => `${r.year}:${r.code}`);

const sameList = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((value, index) => value === b[index]);

/**
 * Where two calendars' months disagree, day by day, in order. A day one calendar does not cover is
 * not compared. Each longest run of differing days of two months forms one stretch. `dayAt` gives
 * a side's day numbers where its calendar does not count them from 1.
 */
export function compareRuns(
  a: readonly MonthRun[],
  b: readonly MonthRun[],
  dayAt: { a?: DayAt; b?: DayAt } = {},
): { stretches: Stretch[]; kinds: Kinds } {
  const dayA = dayAt.a ?? countedDay;
  const dayB = dayAt.b ?? countedDay;
  const stretches: Stretch[] = [];
  for (const left of a) {
    for (const right of b) {
      const from = Math.max(left.from, right.from);
      const to = Math.min(left.to, right.to);
      let open: Stretch | null = null;
      for (let offset = from; offset <= to; offset += 1) {
        const pair = {
          a: reading(left, offset, dayA),
          b: reading(right, offset, dayB),
        };
        if (!differs(pair.a, pair.b)) {
          open = null;
        } else if (open === null) {
          open = { from: offset, to: offset, ...pair };
          stretches.push(open);
        } else {
          open.to = offset;
        }
      }
    }
  }
  stretches.sort((x, y) => x.from - y.from);
  return {
    stretches,
    kinds: {
      newYear: !sameList(newYearStarts(a), newYearStarts(b)),
      leap: !sameList(leapCodes(a), leapCodes(b)),
      month: stretches.length > 0,
    },
  };
}
