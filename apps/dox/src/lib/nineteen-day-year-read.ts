/**
 * What the library says about a Badíʿ year and one day of it, for the Nineteen-Day Year.
 *
 * The tool asks the library for the year's first day, then walks the year one month code at a
 * time: each row starts the day after the last one ends (`addDate` by the length the library
 * read). Every row's code and length, the year's length and the two holy days come from the
 * library; the module holds no month code, no month length and no leap rule. The build answers `""`
 * for text that is no whole year (the signal state) and for a whole year past the range ("no date in
 * this calendar"), and the printed call says so.
 *
 * No DOM. The mount keeps one `yearReader` for its life, so a day that moves inside a year reads
 * no row again, and the WebMCP tool calls the same functions.
 */
import { BAHAI_RANGE } from "~/data/calendar-ranges";
import { addDays, fieldOf, readCall, todaysFields } from "./calendrical-calls";
import type { BahaiLib } from "./bahai-lib";
import type { CalendricalCall } from "./calendrical-lib";
import { isoText } from "./calendrical-text";
import { literal } from "./literal";
import type { YearState } from "./nineteen-day-year";
import { yearNumber } from "./year-input";

// ---------------------------------------------------------------------------
// A year
// ---------------------------------------------------------------------------

/** One row of the year: a month code and the days it has. */
export interface YearRow {
  code: string;
  /** The ISO date of its first day. */
  first: string;
  days: number;
}

/** A holy day placed in the year's rows. */
interface HolyDay {
  key: "bab" | "bahaullah";
  /** What the marked list says. */
  word: string;
  iso: string;
  /** The index of its row. */
  row: number;
  /** Its day in the row, from 1. */
  day: number;
}

export interface YearFacts {
  kind: "year";
  year: number;
  /** The ISO date of the year's first day. */
  first: string;
  /** The year's days, from the library. */
  days: number;
  rows: readonly YearRow[];
  holy: readonly HolyDay[];
  /** The build of the year's first day, as printed. */
  firstCall: CalendricalCall;
  /** Every call that read the year, in order. */
  calls: readonly CalendricalCall[];
}

export interface Refused {
  kind: "refused";
  /** What the library refused: the year, or a day outside the year it read. */
  of: "year" | "day";
  /** The call that shows it: the build the library answered `""` to, or the read of the year's length. */
  call: CalendricalCall;
}

/** A whole year the library reads nothing in: it lies past the calendar's range. */
export interface Outside {
  kind: "outside";
  /** The call the library answered `""` to. */
  call: CalendricalCall;
}

export type YearReading = YearFacts | Refused | Outside;

/** The month code the year's first day is built from. */
const FIRST_MONTH_CODE = "M01";

const HOLY_DAYS = [
  ["bab", "Birth of the Báb", "birthOfTheBab"],
  ["bahaullah", "Birth of Baháʼuʼlláh", "birthOfBahaullah"],
] as const;

/** The most calls the widest reading prints: the year's first build, a read and an `addDate` for each row but the last, the two holy days' call and read, and the chosen day's four. */
export const MAX_CALL_LINES =
  1 + BAHAI_RANGE.rows * 2 - 1 + HOLY_DAYS.length * 2 + 4;

/**
 * The rows of year `year`: from its first day, each row is as long as the library reads its
 * month code to be, and the next starts that many days on. `Refused` when the library has no such
 * year.
 */
function readYear(lib: BahaiLib, year: number): YearReading {
  const adapter = lib.adapters.bahai;
  const firstCall = adapter.buildFromYear(year, FIRST_MONTH_CODE, 1);
  // Text that is no integer is refused; a whole year with no answer lies outside the range.
  const unread: Refused | Outside = Number.isNaN(year)
    ? { kind: "refused", of: "year", call: firstCall }
    : { kind: "outside", call: firstCall };
  if (firstCall.result === "") return unread;
  const rows: YearRow[] = [];
  const calls: CalendricalCall[] = [firstCall];
  let start = firstCall.result;
  let days = 0;
  for (let i = 0; i < BAHAI_RANGE.rows; i += 1) {
    const read = adapter.read(start);
    if (read.kind === "refused") return unread;
    calls.push(readCall(read));
    const length = Number(fieldOf(read.fields, "daysInMonth"));
    rows.push({
      code: fieldOf(read.fields, "monthCode"),
      first: start,
      days: length,
    });
    days = Number(fieldOf(read.fields, "daysInYear"));
    if (i === BAHAI_RANGE.rows - 1) break;
    const next = addDays(lib, start, length);
    calls.push(next);
    start = next.result;
    if (start === "") return unread;
  }
  const holy: HolyDay[] = [];
  for (const [key, word, name] of HOLY_DAYS) {
    const iso = lib[name](year);
    calls.push({ call: `${name}(${year})`, result: iso });
    const read = iso === "" ? null : adapter.read(iso);
    if (read === null || read.kind === "refused") continue;
    calls.push(readCall(read));
    const row = rows.findIndex(
      (r) => r.code === fieldOf(read.fields, "monthCode"),
    );
    if (row >= 0) {
      holy.push({
        key,
        word,
        iso,
        row,
        day: Number(fieldOf(read.fields, "day")),
      });
    }
  }
  return {
    kind: "year",
    year,
    first: firstCall.result,
    days,
    rows,
    holy,
    firstCall,
    calls,
  };
}

/**
 * A reader of years that remembers the ones it has read, for the life of one mount. A refused
 * year is asked again, because the answer is one call.
 */
export function yearReader(lib: BahaiLib): (year: number) => YearReading {
  const known = new Map<number, YearFacts>();
  return (year) => {
    const kept = known.get(year);
    if (kept !== undefined) return kept;
    const read = readYear(lib, year);
    if (read.kind === "year") known.set(year, read);
    return read;
  };
}

// ---------------------------------------------------------------------------
// A day
// ---------------------------------------------------------------------------

interface DayFacts {
  /** From 1, inside the year. */
  dayOfYear: number;
  iso: string;
  code: string;
  /** The day in its row. */
  day: number;
  /** The index of its row in `YearFacts.rows`. */
  row: number;
  /** The ISO date the day starts at sunset on: the day before. */
  eve: string;
  /** The date written in the state's locale; `""` when the library has no such locale. */
  text: string;
  /** The calls that read the day, in order. */
  calls: readonly CalendricalCall[];
}

/**
 * The facts of day `dayOfYear` (from 1) of a year the library read: its ISO date, its code and
 * day, its eve and its text. `null` when the library answers none of them, which a year it read
 * does not do.
 */
function dayFacts(
  lib: BahaiLib,
  facts: YearFacts,
  dayOfYear: number,
  locale: string,
): DayFacts | null {
  const toDay = addDays(lib, facts.first, dayOfYear - 1);
  const iso = toDay.result;
  if (iso === "") return null;
  const adapter = lib.adapters.bahai;
  const read = adapter.read(iso);
  if (read.kind === "refused") return null;
  const code = fieldOf(read.fields, "monthCode");
  const day = Number(fieldOf(read.fields, "day"));
  const row = facts.rows.findIndex((r) => r.code === code);
  const eve = lib.plain.subtractDate(iso, { days: 1 });
  const text = isoText(lib, iso, locale);
  return {
    dayOfYear,
    iso,
    code,
    day,
    row,
    eve,
    text: text.result,
    calls: [
      toDay,
      readCall(read),
      {
        call: `subtractDate(${literal(iso)}, ${literal({ days: 1 })})`,
        result: eve,
      },
      text,
    ],
  };
}

/** What one reading of the controls gives the page. */
export type Reading =
  | { kind: "ok"; facts: YearFacts; day: DayFacts }
  | Refused
  | Outside;

/**
 * The reading of `state`: the year's rows and the chosen day. A year that is no integer or past
 * the range, and a
 * day that is no whole number inside the year it read, are `Refused`; the printed call is the
 * build the library answered `""` to, or the read that gave the year's length.
 */
export function readingOf(
  lib: BahaiLib,
  readYearOf: (year: number) => YearReading,
  state: YearState,
): Reading {
  const year = readYearOf(yearNumber(state.year));
  if (year.kind !== "year") return year;
  const dayOfYear = yearNumber(state.day);
  if (!Number.isInteger(dayOfYear) || dayOfYear < 1 || dayOfYear > year.days) {
    return {
      kind: "refused",
      of: "day",
      call: year.calls[1] ?? year.firstCall,
    };
  }
  const day = dayFacts(lib, year, dayOfYear, state.locale);
  if (day === null) {
    return { kind: "refused", of: "day", call: year.firstCall };
  }
  return { kind: "ok", facts: year, day };
}

/**
 * The day to keep when the reader moves to `facts`' year: a day past its end becomes its last
 * day, so dragging the year slider never lands on a day that year does not have.
 */
export function dayFitting(facts: YearFacts, day: string): string {
  return yearNumber(day) > facts.days ? String(facts.days) : day;
}

/** Every call the reading made, in order: what the frame, the chat tool and the page tool print. */
export function callsOf(reading: Reading): readonly CalendricalCall[] {
  return reading.kind === "ok"
    ? [...reading.facts.calls, ...reading.day.calls]
    : [reading.call];
}

/** Today's year and day of the year, or `null` when today is outside the library's range. */
export function todayState(lib: BahaiLib, locale: string): YearState | null {
  const fields = todaysFields(lib.adapters.bahai);
  if (fields === null) return null;
  return {
    year: fieldOf(fields, "year"),
    day: fieldOf(fields, "dayOfYear"),
    locale,
  };
}

/** The extra days of a year: the row shorter than the rest, or `null` when every row is as long. */
export function extraRow(facts: YearFacts): YearRow | null {
  return facts.rows.find((r) => r.days < BAHAI_RANGE.longestMonth) ?? null;
}

/**
 * The day of the year at one cell of the grid: `column` (from 0) of row `row` (from 0). `null`
 * for a cell past the end of its row, which the grid draws as an empty outline.
 */
export function dayOfCell(
  rows: readonly YearRow[],
  row: number,
  column: number,
): number | null {
  const target = rows[row];
  if (target === undefined || column < 0 || column >= target.days) return null;
  return rows.slice(0, row).reduce((sum, r) => sum + r.days, 0) + column + 1;
}
