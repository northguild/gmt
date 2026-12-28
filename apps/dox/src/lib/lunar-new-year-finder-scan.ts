/**
 * The Lunar New Year Finder's whole-slider scan and the words it prints: every year
 * of the slider, both calendars, both directions, GMT's date against the browser's. No DOM.
 */
import type { CalendarLib } from "./calendar-lib";
import { nativeIso } from "./lunar-new-year-finder";
import { lunarRow } from "./lunar-calendars";
import { firstOf } from "./lunar-reader";
import {
  LUNISOLAR_CALENDARS,
  type LunisolarCalendar,
} from "./calendar-systems";
import type { NativeTemporal } from "./native-temporal";
import { readersYear, sliderRange } from "./year-input";
import { createSlicer } from "./yield-to-main";
import { NO_DATE } from "./calendrical-text";

// ---------------------------------------------------------------------------
// The whole-slider scan
// ---------------------------------------------------------------------------

export type Outcome = "match" | "differs" | "refused" | typeof NO_DATE;

interface YearScan {
  /** GMT's fields to ISO against the browser's. */
  forward: Record<LunisolarCalendar, Outcome>;
  /** The browser's ISO date back to GMT's fields: `M01`, day 1. */
  back: Record<LunisolarCalendar, Outcome>;
  /** For a differing year: GMT's ISO date and the browser's. */
  detail: Record<
    LunisolarCalendar,
    { gmt: string | null; native: string | null }
  >;
}

/** One year, both calendars, both directions. */
export function scanYear(
  lib: CalendarLib,
  native: NativeTemporal,
  year: number,
): YearScan {
  const forward = {} as Record<LunisolarCalendar, Outcome>;
  const back = {} as Record<LunisolarCalendar, Outcome>;
  const detail = {} as YearScan["detail"];
  for (const calendar of LUNISOLAR_CALENDARS) {
    const first = firstOf(lib, year, calendar);
    const gmt = first === "" ? "" : lib.convertDateToCalendar(first, "iso8601");
    const theirs = nativeIso(native, year, calendar);
    detail[calendar] = { gmt: gmt === "" ? null : gmt, native: theirs };
    if (gmt === "") {
      forward[calendar] = NO_DATE;
      back[calendar] = NO_DATE;
      continue;
    }
    if (theirs === null) {
      forward[calendar] = "refused";
      back[calendar] = "refused";
      continue;
    }
    forward[calendar] = theirs === gmt ? "match" : "differs";
    const fields = lib.convertDateToCalendar(theirs, calendar);
    back[calendar] =
      fields !== "" &&
      lib.parseMonthCodeFromCalendarDate(fields) === "M01" &&
      lib.parseDayFromCalendarDate(fields) === "1"
        ? "match"
        : "differs";
  }
  return { forward, back, detail };
}

export type Direction = "forward" | "back";

export interface Difference {
  year: number;
  calendar: LunisolarCalendar;
  direction: Direction;
  outcome: Exclude<Outcome, "match">;
}

export interface ScanResult {
  /** The years in the range. */
  total: number;
  /** The years scanned so far. */
  checked: number;
  /** Years that matched, by calendar and direction, counted from the scan. */
  matches: Record<LunisolarCalendar, Record<Direction, number>>;
  differences: Difference[];
  /** The scan stopped before the end of the range. */
  stopped: boolean;
}

export function emptyScan(total: number): ScanResult {
  return {
    total,
    checked: 0,
    matches: {
      chinese: { forward: 0, back: 0 },
      dangi: { forward: 0, back: 0 },
    },
    differences: [],
    stopped: false,
  };
}

interface ScanOptions {
  signal: AbortSignal;
  /** Called after each slice with the result so far. */
  onProgress?: (result: ScanResult) => void;
  /** Hands the thread back between slices. */
  slicer?: { turn(): Promise<void> };
}

/**
 * Every year of the slider, year by year, in slices that hand the thread back. A signal that
 * aborts ends it before the next year: the library is not called again.
 */
export async function scanRange(
  lib: CalendarLib,
  native: NativeTemporal,
  range: { min: number; max: number },
  o: ScanOptions,
): Promise<ScanResult> {
  const result = emptyScan(range.max - range.min + 1);
  const slicer = o.slicer ?? createSlicer();
  for (let year = range.min; year <= range.max; year += 1) {
    if (o.signal.aborted) {
      result.stopped = true;
      return result;
    }
    const scanned = scanYear(lib, native, year);
    for (const calendar of LUNISOLAR_CALENDARS) {
      for (const direction of ["forward", "back"] as const) {
        const outcome = scanned[direction][calendar];
        if (outcome === "match") result.matches[calendar][direction] += 1;
        else result.differences.push({ year, calendar, direction, outcome });
      }
    }
    result.checked += 1;
    o.onProgress?.(result);
    await slicer.turn();
  }
  return result;
}

/** The slider's range, from the reader's year. */
export function scanRangeOf(thisYear: number = readersYear()): {
  min: number;
  max: number;
} {
  return sliderRange(thisYear);
}

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

export const DIRECTION_NAMES: Record<Direction, string> = {
  forward: "Fields to ISO",
  back: "ISO to fields",
};

/** "{n} of {total} years match", the count from the scan. */
export function matchText(matched: number, total: number): string {
  return `${matched} of ${total} years match`;
}

export const SCAN_IDLE_TEXT = "Not run yet";

export function progressText(result: ScanResult): string {
  if (result.stopped)
    return `Stopped after ${result.checked} of ${result.total} years`;
  return result.checked === result.total
    ? `Checked all ${result.total} years`
    : `Checked ${result.checked} of ${result.total} years`;
}

/** How many differing years are named; the rest are counted. */
export const DIFFERENCES_SHOWN = 12;

export function differencesText(result: ScanResult): string {
  if (result.differences.length === 0) return "Years that differ: none";
  const named = result.differences
    .slice(0, DIFFERENCES_SHOWN)
    .map(
      (d) =>
        `${d.year} ${lunarRow(d.calendar).yearStart}, ${DIRECTION_NAMES[d.direction].toLowerCase()}${d.outcome === "differs" ? "" : ` (${d.outcome})`}`,
    )
    .join("; ");
  const more = result.differences.length - DIFFERENCES_SHOWN;
  return `Years that differ: ${named}${more > 0 ? `; and ${more} more` : ""}`;
}

/** The leap-month plate's words. */
export const NO_LEAP_TEXT = "none";
