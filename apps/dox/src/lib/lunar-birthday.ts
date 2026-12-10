/**
 * Pure helpers for the Lunar Birthday (CORE-117).
 *
 * The reader gives an ISO birth date, the lunisolar calendar the birthday is kept in, a first
 * year and a locale. The tool reads the birth date's month and day in that calendar, then, for
 * each of eight years, sets three answers side by side: the exact date (`buildCalendarDateFromYear`),
 * what `addDate` gives when it constrains a missing month or day, and what it gives when it
 * rejects. Every date, code and text comes from the library; this module holds the state, the
 * arguments a link or the chat can seed, the model and the printed calls.
 *
 * No DOM. Anything that reads the library takes a `CalendarLib` first. The module holds no
 * month-code grammar and no leap rule: a leap month is a code that ends in `L`, compared as a
 * string, and a month or day moved is a code or date that differs from the stored one.
 */
import type { CalendarLib } from "./calendar-lib";
import { NO_DATE_TEXT } from "./calendar-converter";
import {
  LUNISOLAR_CALENDARS,
  type LunisolarCalendar,
} from "./calendar-systems";
import { localeList } from "./curated-timezones";
import { literal } from "./literal";
import {
  BIRTHDAY_PRESETS,
  type BirthdayPreset,
} from "./lunar-birthday-presets";
import { WIDEST_DATE, WIDEST_MONTH_CODE, widestWritten } from "./widest-date";
import { integerText, readersYear, yearNumber } from "./year-input";
import { ROW_COUNT, yearSpan } from "./year-rows";

export { BIRTHDAY_PRESETS } from "./lunar-birthday-presets";

export const CUSTOM_PRESET_ID = "custom";

const READ_OPTIONS = { month: "long", day: "numeric" } as const;

// ---------------------------------------------------------------------------
// State and arguments
// ---------------------------------------------------------------------------

export interface BirthdayState {
  /** The text typed: anything is passed to the library, which judges it. */
  birth: string;
  calendar: LunisolarCalendar;
  /** The first of the eight years, as typed. */
  year: string;
  locale: string;
}

export function presetState(
  preset: BirthdayPreset,
  thisYear: number = readersYear(),
): BirthdayState {
  return {
    birth: preset.birth,
    calendar: preset.calendar,
    year: String(preset.year ?? thisYear),
    locale: preset.locale,
  };
}

export interface LunarBirthdayArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  birth?: string;
  calendar?: string;
  year?: number | string;
  locale?: string;
}

/** Whether the args seed anything. */
export function isSeeded(args: LunarBirthdayArgs): boolean {
  return Object.values(args).some((v) => v !== undefined);
}

function isLunisolar(value: unknown): value is LunisolarCalendar {
  return LUNISOLAR_CALENDARS.some((c) => c === value);
}

/**
 * Seed arguments as controls. A birth date is kept as typed, so a link can carry a cleared field
 * or a date the library refuses; a year that is not an integer keeps its text; a calendar that is
 * neither lunisolar calendar falls back to the preset's.
 */
export function readArgs(
  args: LunarBirthdayArgs,
  thisYear: number = readersYear(),
): BirthdayState {
  const named = BIRTHDAY_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? BIRTHDAY_PRESETS[0]!, thisYear);
  if (args.birth !== undefined) state.birth = args.birth;
  if (isLunisolar(args.calendar)) state.calendar = args.calendar;
  const year = integerText(args.year);
  if (year !== null) state.year = year;
  else if (typeof args.year === "string" && args.year.trim() !== "") {
    state.year = args.year;
  }
  if (args.locale !== undefined && args.locale !== "")
    state.locale = args.locale;
  return state;
}

/** The preset the four controls match, or `custom`. */
export function matchPreset(
  state: BirthdayState,
  thisYear: number = readersYear(),
): string {
  const hit = BIRTHDAY_PRESETS.find((p) => {
    const want = presetState(p, thisYear);
    return (
      want.birth === state.birth &&
      want.calendar === state.calendar &&
      want.year === state.year &&
      want.locale === state.locale
    );
  });
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `{ preset }` alone while the state matches one, else the four values. */
export function permalinkOf(
  state: BirthdayState,
  thisYear: number = readersYear(),
): Record<string, unknown> {
  const preset = matchPreset(state, thisYear);
  if (preset !== CUSTOM_PRESET_ID) return { preset };
  return {
    birth: state.birth,
    calendar: state.calendar,
    year: state.year,
    locale: state.locale,
  };
}

/** The locale options: the presets' regionless locales, then the converter list, then the state's. */
export function localeOptions(current: string): string[] {
  return localeList(
    current,
    BIRTHDAY_PRESETS.map((p) => p.locale),
  );
}

// ---------------------------------------------------------------------------
// The model
// ---------------------------------------------------------------------------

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
  /** The RFC 9557 string. */
  written: string;
  year: number;
  monthCode: string;
  day: number;
  /** The date as month and day text in the locale, `""` when the locale gave none. */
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

/** The leap marker, as the library writes it: the month code ends in `L`. */
export function isLeapCode(code: string): boolean {
  return code.endsWith("L");
}

/** Read the birth date in the calendar, or `null` when the library refuses it. */
function readFacts(
  lib: CalendarLib,
  state: BirthdayState,
  calls: string[],
): BirthFacts | null {
  const valid = lib.isValidDate(state.birth);
  calls.push(`isValidDate(${literal(state.birth)}); // ${valid}`);
  if (!valid) return null;
  const written = lib.convertDateToCalendar(state.birth, state.calendar);
  calls.push(
    `convertDateToCalendar(${literal(state.birth)}, ${literal(state.calendar)}); // ${literal(written)}`,
  );
  if (written === "") return null;
  const read = (name: string, call: (value: string) => string): string => {
    const value = call(written);
    calls.push(`${name}(${literal(written)}); // ${literal(value)}`);
    return value;
  };
  const year = yearNumber(
    read("parseYearFromCalendarDate", lib.parseYearFromCalendarDate),
  );
  const monthCode = read(
    "parseMonthCodeFromCalendarDate",
    lib.parseMonthCodeFromCalendarDate,
  );
  const day = yearNumber(
    read("parseDayFromCalendarDate", lib.parseDayFromCalendarDate),
  );
  if (!Number.isInteger(year) || !Number.isInteger(day) || monthCode === "")
    return null;
  const options = { calendar: state.calendar, ...READ_OPTIONS };
  const reads = lib.formatDate(state.birth, state.locale, options);
  calls.push(
    `formatDate(${literal(state.birth)}, ${literal(state.locale)}, ${literal(options)}); // ${literal(reads)}`,
  );
  return { written, year, monthCode, day, reads, leap: isLeapCode(monthCode) };
}

/** An ISO date from a calendar date, or `NO_DATE_TEXT` for the `""` the library answers with. */
function isoCell(
  lib: CalendarLib,
  date: string,
  calls: string[] | null,
): string {
  if (date === "") return NO_DATE_TEXT;
  const iso = lib.convertDateToCalendar(date, "iso8601");
  calls?.push(
    `convertDateToCalendar(${literal(date)}, "iso8601"); // ${literal(iso)}`,
  );
  return iso === "" ? NO_DATE_TEXT : iso;
}

/** One row of the table, with the calls it made when `calls` is given. */
function birthRow(
  lib: CalendarLib,
  facts: BirthFacts,
  calendar: LunisolarCalendar,
  year: number,
  calls: string[] | null = null,
): BirthRow {
  if (!Number.isInteger(year)) return BLANK_ROW;
  const exact = lib.buildCalendarDateFromYear(
    year,
    facts.monthCode,
    facts.day,
    calendar,
  );
  calls?.push(
    `buildCalendarDateFromYear(${year}, ${literal(facts.monthCode)}, ${facts.day}, ${literal(calendar)}); // ${literal(exact)}`,
  );
  const exactCell = isoCell(lib, exact, calls);
  const later = (overflow: "constrain" | "reject"): string => {
    const duration = { years: year - facts.year };
    const options = { overflow };
    const date = lib.addDate(facts.written, duration, options);
    calls?.push(
      `addDate(${literal(facts.written)}, ${literal(duration)}, ${literal(options)}); // ${literal(date)}`,
    );
    return date;
  };
  const constrained = later("constrain");
  const code =
    constrained === "" ? null : lib.parseMonthCodeFromCalendarDate(constrained);
  if (code !== null) {
    calls?.push(
      `parseMonthCodeFromCalendarDate(${literal(constrained)}); // ${literal(code)}`,
    );
  }
  const constrainCell = isoCell(lib, constrained, calls);
  const rejectCell = isoCell(lib, later("reject"), calls);
  return {
    year,
    exact: exactCell,
    verdict: verdictOf(exact, constrained, code, facts.monthCode),
    constrain: constrainCell,
    constrainCode: code,
    reject: rejectCell,
  };
}

/** Kept or moved, from the library alone: a date built, or the code of the date it constrained to. */
function verdictOf(
  exact: string,
  constrained: string,
  code: string | null,
  monthCode: string,
): Verdict {
  if (exact !== "") return "kept";
  if (constrained === "") return "no date";
  return code === monthCode ? "day moved" : "month moved";
}

/** Build everything the page draws for one state. */
export function buildModel(lib: CalendarLib, state: BirthdayState): BirthModel {
  const calls: string[] = [];
  const facts = readFacts(lib, state, calls);
  const start = yearNumber(state.year);
  const rows = yearSpan(start, ROW_COUNT, (year) =>
    facts === null
      ? BLANK_ROW
      : birthRow(
          lib,
          facts,
          state.calendar,
          year,
          year === start ? calls : null,
        ),
  );
  return { facts, rows, calls };
}

/**
 * The locale's text of each preset's birth date in each calendar, the Born-on plate's line width.
 * The widest ISO date is outside the years the calendars are computed for, so the presets, which
 * hold a leap month and a thirtieth day, stand in for it.
 */
export function readsSamples(lib: CalendarLib, locale: string): string[] {
  return BIRTHDAY_PRESETS.flatMap((p) =>
    LUNISOLAR_CALENDARS.map((calendar) =>
      lib.formatDate(p.birth, locale, { calendar, ...READ_OPTIONS }),
    ),
  ).filter((text) => text !== "");
}

/** The widest text each Born-on plate value can take, one per calendar. */
export const WRITTEN_SAMPLES = LUNISOLAR_CALENDARS.map(widestWritten);

export const MONTH_SAMPLES = [WIDEST_MONTH_CODE];

/**
 * The printed calls at their widest: the lines the mount prints, built by the same function over
 * a library whose every call takes its longest path. It is the calls frame's hidden twin, so the
 * frame holds one height whatever the reader picks.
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
  return buildModel(wide, {
    birth: WIDEST_DATE,
    calendar: "chinese",
    year: "-271821",
    locale: BIRTHDAY_PRESETS[0]!.locale,
  }).calls.join("\n");
}
