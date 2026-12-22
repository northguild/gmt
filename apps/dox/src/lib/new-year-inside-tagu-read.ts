/**
 * What the library says about the first two months of a Burmese lunar year, for New Year Inside
 * Tagu: the printed year, `solarYear`, stays the old one for the first days of the new lunar
 * year, and the first day it equals `year` is New Year's Day.
 *
 * The tool asks the library for M01 1 of a lunar year, then walks one day at a time with `addDate`
 * and `read`, for as long as the day is in M01 or M02. A day whose `solarYear` is not the lunar
 * year prints the old year. Nothing here adds to `solarYear`, and the module holds no month
 * length: the length of the stretch is what the walk read. A year the library refuses (`""` from
 * the build) is the signal state; a year it does not read is `out-of-range`, a correct answer.
 *
 * No DOM. The mount keeps one `yearReader` for its life, and the WebMCP tool calls the same
 * functions.
 */
import { BURMESE_RANGE } from "~/data/burmese-calendar";
import { fieldOf, readCall } from "./calendrical-calls";
import type { CalendricalCall, CalendricalLib } from "./calendrical-lib";
import { literal } from "./literal";
import type { YearState } from "./new-year-inside-tagu";
import { yearNumber } from "./year-input";

/** One day of the stretch: where it is in the lunar year and the year printed on it. */
interface StretchDay {
  iso: string;
  monthCode: string;
  /** The day of its month, from 1. */
  day: number;
  /** The lunar year, from `year`. */
  year: number;
  /** The year printed on the day, from `solarYear`. */
  solarYear: number;
}

/** The two month codes the stretch covers: where New Year can fall. */
const STRETCH_CODES: readonly string[] = ["M01", "M02"];
const FIRST_DAY = { code: "M01", day: 1 } as const;

/** The most days the stretch has: two of the longest month. */
export const MAX_STRETCH = BURMESE_RANGE.longestMonth * 2;

/**
 * The most calls a reading prints: the build, the `diffDate` and the cursor day's read.
 */
export const MAX_CALL_LINES = 3;

export interface YearFacts {
  kind: "ready";
  year: number;
  /** M01 1 of the lunar year. */
  tagu1: string;
  /** The first day that prints the new year. */
  newYear: string;
  /** Days of the new lunar year that print the old year: from `tagu1` to `newYear`. */
  oldDays: number;
  /** Every day of M01 and M02, in order. */
  stretch: readonly StretchDay[];
  /** The calls that read the year: the build and the `diffDate`. */
  calls: readonly CalendricalCall[];
}

export interface Refused {
  kind: "refused";
  /** The call that shows it: the build the library answered `""` to. */
  call: CalendricalCall;
}

interface OutOfRange {
  kind: "out-of-range";
  year: number;
  call: CalendricalCall;
}

export type YearReading = YearFacts | Refused | OutOfRange;

/** The cursor: one day of the stretch and its position, counted from 1. */
export interface Cursor extends StretchDay {
  position: number;
  /** The call that read it, as printed. */
  call: CalendricalCall;
}

export type Reading =
  | { kind: "ready"; facts: YearFacts; cursor: Cursor }
  | Refused
  | OutOfRange;

function readYear(lib: CalendricalLib, year: number): YearReading {
  const adapter = lib.adapters.burmese;
  if (!Number.isInteger(year)) {
    return {
      kind: "refused",
      call: { call: `buildDateFromBurmeseCalendarYear(${year})`, result: "" },
    };
  }
  const build = adapter.buildFromYear(year, FIRST_DAY.code, FIRST_DAY.day);
  if (build.result === "") {
    const inRange =
      year >= BURMESE_RANGE.firstWholeYear &&
      year <= BURMESE_RANGE.lastWholeYear;
    return inRange
      ? { kind: "refused", call: build }
      : { kind: "out-of-range", year, call: build };
  }
  const stretch: StretchDay[] = [];
  let iso = build.result;
  for (let i = 0; i < MAX_STRETCH; i += 1) {
    const read = adapter.read(iso);
    if (read.kind === "refused") break;
    const monthCode = fieldOf(read.fields, "monthCode");
    if (!STRETCH_CODES.includes(monthCode)) break;
    stretch.push({
      iso,
      monthCode,
      day: Number(fieldOf(read.fields, "day")),
      year: Number(fieldOf(read.fields, "year")),
      solarYear: Number(fieldOf(read.fields, "solarYear")),
    });
    iso = lib.plain.addDate(iso, { days: 1 });
    if (iso === "") break;
  }
  if (stretch.length === 0) return { kind: "refused", call: build };
  const first = stretch[0]!;
  const newYear = stretch.find((d) => d.solarYear === year) ?? first;
  const oldDays = lib.plain.diffDate(first.iso, newYear.iso, "days");
  if (typeof oldDays !== "number") return { kind: "refused", call: build };
  return {
    kind: "ready",
    year,
    tagu1: first.iso,
    newYear: newYear.iso,
    oldDays,
    stretch,
    calls: [
      build,
      {
        call: `diffDate(${literal(first.iso)}, ${literal(newYear.iso)}, "days")`,
        result: String(oldDays),
      },
    ],
  };
}

/**
 * A reader of years that remembers the ones it has read, for the life of one mount. A year the
 * library refused is asked again, because the answer is one call.
 */
export function yearReader(lib: CalendricalLib): (year: number) => YearReading {
  const known = new Map<number, YearFacts>();
  return (year) => {
    const kept = known.get(year);
    if (kept !== undefined) return kept;
    const read = readYear(lib, year);
    if (read.kind === "ready") known.set(year, read);
    return read;
  };
}

/** The position the cursor text names inside a stretch of `length` days; a position, so clamped. */
export function clampPosition(text: string, length: number): number {
  const n = yearNumber(text);
  if (!Number.isFinite(n)) return 1;
  return Math.min(length, Math.max(1, Math.trunc(n)));
}

/** The reading of `state`: the year's stretch and the cursor day. */
export function readingOf(
  lib: CalendricalLib,
  readYearOf: (year: number) => YearReading,
  state: YearState,
): Reading {
  const facts = readYearOf(yearNumber(state.year));
  if (facts.kind !== "ready") return facts;
  const position = clampPosition(state.day, facts.stretch.length);
  const day = facts.stretch[position - 1]!;
  const read = lib.adapters.burmese.read(day.iso);
  const call: CalendricalCall =
    read.kind === "refused" ? { call: read.call, result: "" } : readCall(read);
  return { kind: "ready", facts, cursor: { ...day, position, call } };
}

/** Every call the reading made, in order: what the frame, the chat tool and the page tool print. */
export function callsOf(reading: Reading): readonly CalendricalCall[] {
  return reading.kind === "ready"
    ? [...reading.facts.calls, reading.cursor.call]
    : [reading.call];
}

/** Whether the day prints the old year. */
export const printsOldYear = (day: StretchDay): boolean =>
  day.solarYear !== day.year;

/**
 * Today's lunar year, with the cursor on today when today is in the stretch and on M01 1 when it
 * is not; `null` when today is outside the range the library reads.
 */
export function todayState(
  lib: CalendricalLib,
  readYearOf: (year: number) => YearReading,
  today: string,
): YearState | null {
  const read = lib.adapters.burmese.read(today);
  if (read.kind === "refused") return null;
  const year = fieldOf(read.fields, "year");
  const facts = readYearOf(yearNumber(year));
  const at =
    facts.kind === "ready"
      ? facts.stretch.findIndex((d) => d.iso === today)
      : -1;
  return { year, day: String(at + 1 || 1) };
}
