/**
 * The Lunar Birthday's model: the birth date read in a calendar, then, for each of eight years,
 * the exact date, what adding years gives when it constrains a missing month or day, and what it
 * gives when it rejects. Every date, code and text comes from the library through the calendar's
 * path (`lunar-birthday-paths.ts`); this module holds the facts, the rows, the verdicts and the
 * printed calls.
 *
 * No DOM. Anything that reads the library takes a `LunarLib` first. The module holds no
 * month-code grammar and no leap rule: a leap month is a code that ends in `L`, compared as a
 * string, and a month or day moved is a code or date that differs from the stored one.
 */
import { calendarRangeLine } from "./calendar-range";
import type { CalendarLib } from "./calendar-lib";
import { NO_CALENDAR_DATE, NO_DATE } from "./calendrical-text";
import { literal } from "./literal";
import { birthPath, type LaterDate } from "./lunar-birthday-paths";
import { BIRTHDAY_PRESETS } from "~/data/lunar-birthday-presets";
import type { BirthdayState } from "./lunar-birthday";
import {
  LUNAR_CALENDARS,
  lunarYearNote,
  type LunarCalendarId,
} from "./lunar-calendars";
import type { LunarLib } from "./lunar-lib";
import {
  isLeapCode,
  printed,
  printedLeap,
  type LunarFields,
} from "./lunar-reader";
import { WIDEST_DATE, WIDEST_MONTH_CODE, widestWritten } from "./widest-date";
import { yearNumber } from "./year-input";
import { ROW_COUNT, yearSpan } from "./year-rows";

/** What each year's row says about the birthday. */
export type Verdict = "kept" | "month moved" | "day moved" | typeof NO_DATE;

/** Every word a verdict slot can show, for its hidden sizer. */
export const VERDICT_WORDS: readonly Verdict[] = [
  "kept",
  "month moved",
  "day moved",
  NO_DATE,
];

/** The birth date in the calendar, as the library read it. */
interface BirthFacts {
  /** The calendar's own written form: an RFC 9557 string, or the ISO date for a calendar with no annotated form. */
  written: string;
  year: number;
  monthCode: string;
  day: number;
  /** The date as text in the locale (a calendar with no locale text gives its month code and day), `""` when none. */
  reads: string;
  leap: boolean;
  /** What a Tibetan or Mongolian almanac calls the leap month, else `null`. */
  almanacName: string | null;
  repeatedDay?: LunarFields["repeatedDay"];
}

/** A date cell: an ISO date, `NO_DATE` for a date the library does not have, `null` for no signal. */
export type Cell = string | null;

export interface BirthRow {
  /** The year as printed, or `null` when the typed year is no integer. */
  year: number | null;
  exact: Cell;
  verdict: Verdict;
  constrain: Cell;
  /** The month code of the constrained date, `null` when there is none. */
  constrainCode: string | null;
  reject: Cell;
}

export interface BirthModel {
  /** `null` when the library refused the birth date, or the calendar does not hold it: no plate has a result. */
  facts: BirthFacts | null;
  /** True when the date is a valid ISO date that the calendar's range does not hold: a correct answer, not NO SIGNAL. */
  outOfRange: boolean;
  /** Which days the calendar has, where the birth date is not one of them; else `""`. */
  rangeLine: string;
  rows: BirthRow[];
  /** The calls to print, in the order they ran. */
  calls: string[];
  /** The line for a birth date or row year before the calendar's rule starts, or `null`. */
  note: string | null;
}

/** A row with no result, as the table is drawn before the library loads. */
export const BLANK_ROW: BirthRow = {
  year: null,
  exact: null,
  verdict: NO_DATE,
  constrain: null,
  constrainCode: null,
  reject: null,
};

/** The birth date read in the calendar: its facts, or why there are none. */
type BirthRead =
  | { kind: "read"; facts: BirthFacts }
  | { kind: "refused" }
  | { kind: "out of range" };

/**
 * Read the birth date in the calendar. A text the library refuses is `refused`; a valid ISO date
 * the calendar's range does not hold is `out of range`.
 */
function readFacts(
  lib: LunarLib,
  state: BirthdayState,
  calls: string[],
): BirthRead {
  const valid = lib.calendar.isValidDate(state.birth);
  printed(calls, `isValidDate(${literal(state.birth)})`, valid);
  if (!valid) return { kind: "refused" };
  const path = birthPath(lib, state.calendar);
  const reading = path.read(state.birth, calls);
  if (reading === null) return { kind: "out of range" };
  const reads = path.text(reading, state.birth, state.locale, calls);
  return {
    kind: "read",
    facts: {
      ...reading,
      reads,
      leap: isLeapCode(reading.monthCode),
      almanacName:
        printedLeap(state.calendar, reading.monthCode).leapName ?? null,
    },
  };
}

/** A row for a birth date the calendar does not hold: every date is a correct "no date". */
const outOfRangeRow = (year: number): BirthRow => ({
  ...BLANK_ROW,
  year: Number.isInteger(year) ? year : null,
  exact: NO_DATE,
  constrain: NO_DATE,
  reject: NO_DATE,
});

/**
 * The year to open the rows on after the calendar changes, so the same birthday stays on screen:
 * the typed year moved by the difference between the two calendars' reads of the birth date. A
 * read that is `null`, or a typed year that is no integer, leaves the year as typed.
 */
export function carryYear(
  lib: LunarLib,
  state: BirthdayState,
  next: LunarCalendarId,
): string {
  const typed = yearNumber(state.year);
  if (!Number.isInteger(typed) || state.calendar === next) return state.year;
  const before = birthPath(lib, state.calendar).read(state.birth, null);
  const after = birthPath(lib, next).read(state.birth, null);
  if (before === null || after === null) return state.year;
  return String(typed + (after.year - before.year));
}

/** One row of the table, with the calls it made when `calls` is given. */
function birthRow(
  lib: LunarLib,
  facts: BirthFacts,
  state: BirthdayState,
  year: number,
  calls: string[] | null,
): BirthRow {
  if (!Number.isInteger(year)) return BLANK_ROW;
  const path = birthPath(lib, state.calendar);
  const { monthCode, day, repeatedDay } = facts;
  const exact = path.exact({ year, monthCode, day, repeatedDay }, calls);
  const years = year - facts.year;
  const constrained = path.later(facts, years, "constrain", calls);
  const rejected = path.later(facts, years, "reject", calls);
  return {
    year,
    exact: exact === "" ? NO_DATE : exact,
    verdict: verdictOf(exact, constrained, facts.monthCode),
    constrain: constrained?.iso ?? NO_DATE,
    constrainCode: constrained?.code ?? null,
    reject: rejected?.iso ?? NO_DATE,
  };
}

/** Kept or moved, from the library alone: a date built, or the code of the date it constrained to. */
function verdictOf(
  exact: string,
  constrained: LaterDate | null,
  monthCode: string,
): Verdict {
  if (exact !== "") return "kept";
  if (constrained === null) return NO_DATE;
  return constrained.code === monthCode ? "day moved" : "month moved";
}

/** Build everything the page draws for one state. */
export function buildModel(lib: LunarLib, state: BirthdayState): BirthModel {
  const calls: string[] = [];
  const birth = readFacts(lib, state, calls);
  const facts = birth.kind === "read" ? birth.facts : null;
  const outOfRange = birth.kind === "out of range";
  const start = yearNumber(state.year);
  const rows = yearSpan(start, ROW_COUNT, (year) => {
    if (facts === null) return outOfRange ? outOfRangeRow(year) : BLANK_ROW;
    return birthRow(lib, facts, state, year, year === start ? calls : null);
  });
  const years = rows.flatMap((r) => (r.year === null ? [] : [r.year]));
  const earliest = Math.min(facts?.year ?? Infinity, ...years);
  return {
    facts,
    outOfRange,
    rangeLine: outOfRange ? calendarRangeLine(state.calendar, state.birth) : "",
    rows,
    calls,
    // A birth date outside the range has its own line, so only the start line is added to it.
    note: lunarYearNote(
      [state.calendar],
      earliest,
      outOfRange ? -Infinity : Math.max(...years),
    ),
  };
}

/** A day that a printed-day calendar numbers twice, the second time: its line is the longest. */
const SECOND_OF_TWO = "2025-11-20";

/**
 * The text of each preset's birth date in each calendar, the Born-on plate's line width. The
 * widest ISO date is outside the years the calendars are computed for, so the presets, which hold
 * a leap month and a thirtieth day, stand in for it.
 */
export function readsSamples(lib: LunarLib, locale: string): string[] {
  return LUNAR_CALENDARS.flatMap(({ id }) => {
    const path = birthPath(lib, id);
    const births = [...BIRTHDAY_PRESETS.map((p) => p.birth), SECOND_OF_TWO];
    return births.map((birth) => {
      const reading = path.read(birth, null);
      return reading === null ? "" : path.text(reading, birth, locale, null);
    });
  }).filter((text) => text !== "");
}

/** The widest text each Born-on plate value can take: the annotated form of each calendar that has one. */
export const WRITTEN_SAMPLES = [
  ...LUNAR_CALENDARS.flatMap((row) =>
    row.source === "system" ? [widestWritten(row.id)] : [],
  ),
  NO_CALENDAR_DATE,
];

export const MONTH_SAMPLES = [WIDEST_MONTH_CODE, NO_CALENDAR_DATE];

/**
 * The printed calls at their widest: the lines the mount prints, built by the same function over
 * a library whose every call takes its longest path. It is the calls frame's hidden twin, so the
 * frame holds one height whatever the reader picks. The longest path is the plain calendar
 * functions' (`chinese`); a calendar with an adapter prints fewer lines.
 */
export function callsSizerText(): string {
  const written = widestWritten("chinese");
  const wide = {
    isValidDate: () => true,
    convertDateToCalendar: () => written,
    parseYearFromCalendarDate: () => "-271821",
    parseMonthCodeFromCalendarDate: () => WIDEST_MONTH_CODE,
    parseDayFromCalendarDate: () => "30",
    formatDate: () => written,
    buildCalendarDateFromYear: () => written,
    addDate: () => written,
  } as unknown as CalendarLib;
  const lib = { calendar: wide } as unknown as LunarLib;
  return buildModel(lib, {
    birth: WIDEST_DATE,
    calendar: "chinese",
    year: "-271821",
    locale: BIRTHDAY_PRESETS[0]!.locale,
  }).calls.join("\n");
}
