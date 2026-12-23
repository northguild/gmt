/**
 * Pure facts for Losar and Tsagaan Sar: where two calendars' New Years fall, year by year, and
 * one chosen year cut into both calendars' months.
 *
 * A New Year is the first day of the walk's first month of a year, so a year that opens on a leap
 * month, or whose first month skips its day 1, is read as the library walks it. The pair comes in
 * as an argument. No DOM: the chart, the plates and the page tool read the same facts.
 */
import { KALACAKRA_RANGE } from "~/data/kalacakra-calendars";
import type { CalendarRange } from "./calendar-year-bounds";
import { isoJan1 } from "./calendar-lag-ruler";
import type { CalendricalLib } from "./calendrical-lib";
import { literal } from "./literal";
import type { LunarCalendarId, LunarPair } from "./lunar-calendars";
import { printedDayAt, printedDaySteps } from "./lunar-printed-steps";
import {
  calendricalReader,
  type LunarReader,
  type LunisolarAdapter,
  type MonthRow,
} from "./lunar-reader";
import {
  compareRuns,
  runsIn,
  scanLunarYears,
  type KnownLunarYears,
  type Stretch,
} from "./lunar-scan";

/** The years the chart shows at once. */
export const WINDOW = 24;
/** The chosen year sits this far into the window set around it. */
const LEAD = 11;
/** The most slider years each side of the year a tool is built on. */
export const SLIDER_REACH = 300;

/** How far apart two New Years are: nothing, some days, or about a month. */
export type Gap = "same" | "days" | "month";

export type YearPair =
  | {
      kind: "both";
      year: number;
      a: string;
      b: string;
      /** Signed days from `a` to `b`. */
      apart: number;
      gap: Gap;
    }
  | {
      kind: "missing";
      year: number;
      which: "a" | "b" | "both";
      /** The New Year of the calendar that has one, else `null`. */
      a: string | null;
      b: string | null;
    };

type Ranges = Readonly<Partial<Record<LunarCalendarId, CalendarRange>>>;
const RANGES: Ranges = KALACAKRA_RANGE;

/** The first years a window can start on: every calendar of the pair has a whole year from `min`. */
export function windowBounds(pair: LunarPair): { min: number; max: number } {
  const ranges = pair.flatMap((id) => RANGES[id] ?? []);
  return {
    min: Math.max(...ranges.map((r) => r.firstWholeYear)),
    max: Math.min(...ranges.map((r) => r.lastWholeYear)) - (WINDOW - 1),
  };
}

/** The first year of the window set around `year`. */
export function windowOf(pair: LunarPair, year: number): number {
  const { min, max } = windowBounds(pair);
  return Math.min(max, Math.max(min, year - LEAD));
}

/** An adapter of a calendar that prints its day numbers. */
type PrintedAdapter = Extract<
  LunisolarAdapter,
  { kind: "lunisolarPrintedDay" }
>;

const adapterOf = (lib: CalendricalLib, id: LunarCalendarId): PrintedAdapter =>
  (lib.adapters as unknown as Record<string, PrintedAdapter>)[id]!;

export const pairReaders = (
  lib: CalendricalLib,
  pair: LunarPair,
): LunarReader[] =>
  pair.map((id) => calendricalReader(id, adapterOf(lib, id), lib.plain));

interface Slicer {
  turn(): Promise<void>;
}

/** Reads the years of the window starting `from`, and one on each side for a chosen end year. */
export function scanWindow(
  lib: CalendricalLib,
  pair: LunarPair,
  from: number,
  known: KnownLunarYears,
  slicer: Slicer,
  signal?: AbortSignal,
): Promise<void> {
  return scanLunarYears(
    pairReaders(lib, pair),
    { from: from - 1, to: from + WINDOW },
    known,
    slicer,
    signal,
  );
}

const rowsOf = (
  known: KnownLunarYears,
  id: LunarCalendarId,
  year: number,
): readonly MonthRow[] => known.get(year)?.[id] ?? [];

const diffDays = (lib: CalendricalLib, a: string, b: string): number | null =>
  lib.plain.diffDate(a, b, "days") as number | null;

/** More than half the first month is a month apart, so no day limit is typed here. */
const gapOf = (apart: number, monthDays: number | null): Gap =>
  apart === 0
    ? "same"
    : monthDays !== null && Math.abs(apart) > monthDays / 2
      ? "month"
      : "days";

/** The two New Years of one year, from the months already read. */
export function yearPair(
  lib: CalendricalLib,
  pair: LunarPair,
  year: number,
  known: KnownLunarYears,
): YearPair {
  const [a, b] = pair.map((id) => rowsOf(known, id, year)[0]);
  if (a === undefined || b === undefined) {
    return {
      kind: "missing",
      year,
      which: a === b ? "both" : a === undefined ? "a" : "b",
      a: a?.first ?? null,
      b: b?.first ?? null,
    };
  }
  const apart = diffDays(lib, a.first, b.first);
  if (apart === null) {
    return { kind: "missing", year, which: "both", a: null, b: null };
  }
  const earlier = apart < 0 ? b : a;
  return {
    kind: "both",
    year,
    a: a.first,
    b: b.first,
    apart,
    gap: gapOf(apart, earlier.days),
  };
}

/** The New Years that differ, whatever by. */
export const differs = (p: YearPair): boolean =>
  p.kind === "both" && p.apart !== 0;

export interface WindowFacts {
  from: number;
  years: readonly YearPair[];
  counts: Record<Gap | "missing", number>;
  /** The days from 1 January the chart's axis spans, from the window's widest dates. */
  axis: { min: number; max: number } | null;
}

/** Room left of the earliest and right of the latest mark, in days. */
const MARGIN = 2;

/** Days from 1 January of `year` to `iso`. */
export const dayOfIsoYear = (
  lib: CalendricalLib,
  year: number,
  iso: string,
): number | null => diffDays(lib, isoJan1(year), iso);

export function windowFacts(
  lib: CalendricalLib,
  pair: LunarPair,
  from: number,
  known: KnownLunarYears,
): WindowFacts {
  const years = Array.from({ length: WINDOW }, (_, i) =>
    yearPair(lib, pair, from + i, known),
  );
  const counts = { same: 0, days: 0, month: 0, missing: 0 };
  const offsets: number[] = [];
  for (const p of years) {
    counts[p.kind === "both" ? p.gap : "missing"] += 1;
    for (const id of pair) {
      const first = rowsOf(known, id, p.year)[0]?.first;
      const at = first === undefined ? null : dayOfIsoYear(lib, p.year, first);
      if (at !== null) offsets.push(at);
    }
  }
  return {
    from,
    years,
    counts,
    axis:
      offsets.length === 0
        ? null
        : {
            min: Math.min(...offsets) - MARGIN,
            max: Math.max(...offsets) + MARGIN,
          },
  };
}

/** A month of the chosen year's run of days. */
export interface ChosenMonth {
  from: number;
  to: number;
  code: string;
  first: string;
  length: number | null;
  opensYear: boolean;
}

export interface ChosenYear {
  pair: YearPair;
  /** The first day of the run, the earlier New Year; `null` where neither calendar has one. */
  first: string | null;
  days: number;
  months: readonly [readonly ChosenMonth[], readonly ChosenMonth[]];
  stretches: readonly Stretch[];
  calls: readonly string[];
}

/** The calls that find one calendar's New Year. */
function newYearCalls(
  lib: CalendricalLib,
  id: LunarCalendarId,
  year: number,
): string[] {
  const calls: string[] = [];
  printedDaySteps(adapterOf(lib, id), lib.plain).first(year, calls);
  return calls;
}

/**
 * The chosen year cut into both calendars' months: from the earlier New Year to the later end of
 * the year, with the months of the years either side where they fall inside. `days` holds the
 * printed day numbers read so far, by calendar.
 */
export function chosenFacts(
  lib: CalendricalLib,
  pair: LunarPair,
  year: number,
  known: KnownLunarYears,
  days: Map<LunarCalendarId, Map<string, number>>,
): ChosenYear {
  const newYears = yearPair(lib, pair, year, known);
  const calls = pair.flatMap((id) => newYearCalls(lib, id, year));
  if (newYears.kind === "both") {
    calls.push(
      `diffDate(${literal(newYears.a)}, ${literal(newYears.b)}, "days"); // ${newYears.apart}`,
    );
  }
  const own = pair.map((id) => rowsOf(known, id, year));
  const starts = own.flatMap((rows) => rows[0]?.first ?? []);
  const first = starts.reduce<string | null>(
    (best, iso) =>
      best === null || (diffDays(lib, best, iso) ?? 0) < 0 ? iso : best,
    null,
  );
  const ends = own.flatMap((rows) => {
    const last = rows.at(-1);
    const at =
      last === undefined || last.days === null || first === null
        ? null
        : diffDays(lib, first, last.first);
    return at === null ? [] : [at + last!.days!];
  });
  if (first === null || ends.length === 0) {
    return {
      pair: newYears,
      first: null,
      days: 1,
      months: [[], []],
      stretches: [],
      calls,
    };
  }
  const window = { first, days: Math.max(...ends) };
  const runs = pair.map((id) =>
    runsIn(
      [year - 1, year, year + 1].flatMap((y) => rowsOf(known, id, y)),
      window,
      (a, b) => diffDays(lib, a, b),
    ),
  );
  const months = pair.map((id, i) =>
    runs[i]!.map((run): ChosenMonth => {
      const row = rowsOf(known, id, run.year).find((r) => r.code === run.code)!;
      return {
        from: run.from,
        to: run.to,
        code: run.code,
        first: row.first,
        length: row.days,
        opensYear: run.startsYear && !run.startsBefore && run.year === year,
      };
    }),
  ) as [ChosenMonth[], ChosenMonth[]];
  const dayAt = (id: LunarCalendarId) => {
    const kept = days.get(id) ?? new Map<string, number>();
    days.set(id, kept);
    return printedDayAt(
      calendricalReader(id, adapterOf(lib, id), lib.plain),
      (n) => lib.plain.addDate(first, { days: n }),
      kept,
    );
  };
  const { stretches } = compareRuns(runs[0]!, runs[1]!, {
    a: dayAt(pair[0]),
    b: dayAt(pair[1]),
  });
  return {
    pair: newYears,
    first,
    days: window.days,
    months,
    stretches,
    calls,
  };
}

/**
 * The nearest year after (`step` 1) or before (-1) `year` whose New Years differ, reading one
 * year per slicer turn out to the slider's ends; `null` where there is none or `signal` aborted.
 */
export async function findSplit(
  lib: CalendricalLib,
  pair: LunarPair,
  year: number,
  step: 1 | -1,
  bounds: { min: number; max: number },
  known: KnownLunarYears,
  slicer: Slicer,
  signal?: AbortSignal,
): Promise<number | null> {
  const readers = pairReaders(lib, pair);
  const last = bounds.max + WINDOW - 1;
  for (let y = year + step; y >= bounds.min && y <= last; y += step) {
    await scanLunarYears(readers, { from: y, to: y }, known, slicer, signal);
    if (signal?.aborted === true) return null;
    if (differs(yearPair(lib, pair, y, known))) return y;
  }
  return null;
}
