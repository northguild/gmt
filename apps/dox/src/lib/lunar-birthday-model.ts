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
import type { CalendarLib } from "./calendar-lib";
import { NO_DATE_TEXT } from "./calendar-converter";
import { literal } from "./literal";
import { birthPath, type LaterDate } from "./lunar-birthday-paths";
import { BIRTHDAY_PRESETS } from "./lunar-birthday-presets";
import type { BirthdayState } from "./lunar-birthday";
import { LUNAR_CALENDARS, sinceNote } from "./lunar-calendars";
import type { LunarLib } from "./lunar-lib";
import { isLeapCode, printed } from "./lunar-reader";
import { WIDEST_DATE, WIDEST_MONTH_CODE, widestWritten } from "./widest-date";
import { yearNumber } from "./year-input";
import { ROW_COUNT, yearSpan } from "./year-rows";

/** What each year's row says about the birthday. */
export type Verdict = "kept" | "month moved" | "day moved" | "no date";

/** Every word a verdict slot can show, for its hidden sizer. */
export const VERDICT_WORDS: readonly Verdict[] = [
  "kept",
  "month moved",
  "day moved",
  "no date",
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
}

/** A date cell: an ISO date, `NO_DATE_TEXT` for a date the library does not have, `null` for no signal. */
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
  /** `null` when the library refused the birth date: no plate has a result. */
  facts: BirthFacts | null;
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
  verdict: "no date",
  constrain: null,
  constrainCode: null,
  reject: null,
};

/** Read the birth date in the calendar, or `null` when the library refuses it. */
function readFacts(
  lib: LunarLib,
  state: BirthdayState,
  calls: string[],
): BirthFacts | null {
  const valid = lib.calendar.isValidDate(state.birth);
  printed(calls, `isValidDate(${literal(state.birth)})`, valid);
  if (!valid) return null;
  const path = birthPath(lib, state.calendar);
  const reading = path.read(state.birth, calls);
  if (reading === null) return null;
  const reads = path.text(reading, state.birth, state.locale, calls);
  return { ...reading, reads, leap: isLeapCode(reading.monthCode) };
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
  const exact = path.exact(
    { year, monthCode: facts.monthCode, day: facts.day },
    calls,
  );
  const years = year - facts.year;
  const constrained = path.later(facts, years, "constrain", calls);
  const rejected = path.later(facts, years, "reject", calls);
  return {
    year,
    exact: exact === "" ? NO_DATE_TEXT : exact,
    verdict: verdictOf(exact, constrained, facts.monthCode),
    constrain: constrained?.iso ?? NO_DATE_TEXT,
    constrainCode: constrained?.code ?? null,
    reject: rejected?.iso ?? NO_DATE_TEXT,
  };
}

/** Kept or moved, from the library alone: a date built, or the code of the date it constrained to. */
function verdictOf(
  exact: string,
  constrained: LaterDate | null,
  monthCode: string,
): Verdict {
  if (exact !== "") return "kept";
  if (constrained === null) return "no date";
  return constrained.code === monthCode ? "day moved" : "month moved";
}

/** Build everything the page draws for one state. */
export function buildModel(lib: LunarLib, state: BirthdayState): BirthModel {
  const calls: string[] = [];
  const facts = readFacts(lib, state, calls);
  const start = yearNumber(state.year);
  const rows = yearSpan(start, ROW_COUNT, (year) =>
    facts === null
      ? BLANK_ROW
      : birthRow(lib, facts, state, year, year === start ? calls : null),
  );
  const years = rows.flatMap((r) => (r.year === null ? [] : [r.year]));
  const earliest = Math.min(facts?.year ?? Infinity, ...years);
  return { facts, rows, calls, note: sinceNote([state.calendar], earliest) };
}

/**
 * The text of each preset's birth date in each calendar, the Born-on plate's line width. The
 * widest ISO date is outside the years the calendars are computed for, so the presets, which hold
 * a leap month and a thirtieth day, stand in for it.
 */
export function readsSamples(lib: LunarLib, locale: string): string[] {
  return LUNAR_CALENDARS.flatMap(({ id }) => {
    const path = birthPath(lib, id);
    return BIRTHDAY_PRESETS.map((p) => {
      const reading = path.read(p.birth, null);
      return reading === null ? "" : path.text(reading, p.birth, locale, null);
    });
  }).filter((text) => text !== "");
}

/** The widest text each Born-on plate value can take: the annotated form of each calendar that has one. */
export const WRITTEN_SAMPLES = LUNAR_CALENDARS.flatMap((row) =>
  row.source === "system" ? [widestWritten(row.id)] : [],
);

export const MONTH_SAMPLES = [WIDEST_MONTH_CODE];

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
