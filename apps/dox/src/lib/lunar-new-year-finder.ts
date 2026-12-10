/**
 * Pure helpers for the Lunar New Year Finder (CORE-117).
 *
 * The reader gives a year. The tool reads the day Chinese New Year and Seollal fall on, the
 * strip calendar's leap month, and that calendar's months for the year, and sets GMT's dates
 * beside the browser's own `Temporal`, if it has one. Every date, code, length, count and
 * weekday comes from the library (`buildCalendarDateFromYear`, `addDate`, `diffDate`,
 * `convertDateToCalendar`, `parse*FromCalendarDate`, `formatDate`) or, for the browser column,
 * from the native `Temporal`. This module holds the state, the arguments a link or the chat can
 * seed, the model, the whole-slider scan and the printed calls.
 *
 * No DOM. Anything that reads the library takes a `CalendarLib` first and a `NativeTemporal |
 * null` second. The module holds no month-code grammar and no leap rule: the leap month is the
 * code the walk found that ends in `L`, compared as a string.
 */
import type { CalendarLib } from "./calendar-lib";
import { literal } from "./literal";
import type { NativeTemporal } from "./native-temporal";
import {
  LOCALE_OF,
  LUNAR_PRESETS,
  type LunarPreset,
  type StripCalendar,
} from "./lunar-new-year-finder-presets";
import { integerText, readersYear, yearNumber } from "./year-input";

export {
  LUNAR_PRESETS,
  type StripCalendar,
} from "./lunar-new-year-finder-presets";

/** The library's year range for a PlainDate, which no date here can leave. */
export const WIDEST_DATE = "+275760-09-13";

/** The rows the month strip always draws: the most months a lunisolar year has. */
export const SLOT_COUNT = 13;

/** The walk stops here even if a year kept going, so a bad library cannot loop it. */
const WALK_LIMIT = 24;

export const CALENDARS: readonly StripCalendar[] = ["chinese", "dangi"];

export const CALENDAR_NAMES: Record<StripCalendar, string> = {
  chinese: "Chinese New Year",
  dangi: "Seollal",
};

export const NO_NATIVE_TEXT = "This browser has no built-in Temporal";
export const NO_YEAR_TEXT = "Type a whole year";
export const REFUSED_TEXT = "refused";

const WEEKDAY_OPTIONS = { weekday: "long" } as const;

export const CUSTOM_PRESET_ID = "custom";

// ---------------------------------------------------------------------------
// State and arguments
// ---------------------------------------------------------------------------

export interface LunarState {
  /** The text typed: any integer is passed to the library, which judges it. */
  year: string;
  /** The calendar the month strip walks. */
  calendar: StripCalendar;
}

export function presetState(
  preset: LunarPreset,
  thisYear: number = readersYear(),
): LunarState {
  return { year: String(preset.year ?? thisYear), calendar: preset.calendar };
}

export interface LunarNewYearArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  year?: number | string;
  calendar?: string;
}

/** Whether the args seed anything. */
export function isSeeded(args: LunarNewYearArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

function isStripCalendar(value: unknown): value is StripCalendar {
  return CALENDARS.some((c) => c === value);
}

/**
 * Seed arguments as controls. Typed values (the chat) and their text forms (a permalink) both
 * land here; anything unusable falls back to the first preset's value for that control. A typed
 * year that is not an integer keeps its text, so a link can carry the state it was copied from.
 */
export function readArgs(
  args: LunarNewYearArgs,
  thisYear: number = readersYear(),
): LunarState {
  const named = LUNAR_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? LUNAR_PRESETS[0]!, thisYear);
  const year = integerText(args.year);
  if (year !== null) state.year = year;
  else if (typeof args.year === "string" && args.year.trim() !== "") {
    state.year = args.year;
  }
  if (isStripCalendar(args.calendar)) state.calendar = args.calendar;
  return state;
}

/** The preset the two controls match, or `custom`. */
export function matchPreset(
  state: LunarState,
  thisYear: number = readersYear(),
): string {
  const hit = LUNAR_PRESETS.find((p) => {
    const want = presetState(p, thisYear);
    return want.year === state.year && want.calendar === state.calendar;
  });
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/**
 * The permalink payload: `{ preset }` alone while the state matches one, else the year and the
 * calendar as strings (a year outside 1900 to 2100 is dropped from a link when it is a number).
 */
export function permalinkOf(
  state: LunarState,
  thisYear: number = readersYear(),
): Record<string, unknown> {
  const preset = matchPreset(state, thisYear);
  if (preset !== CUSTOM_PRESET_ID) return { preset };
  return { year: state.year, calendar: state.calendar };
}

// ---------------------------------------------------------------------------
// The model
// ---------------------------------------------------------------------------

/** A New Year: its ISO date and weekday, or `null` where the library placed nothing. */
interface NewYear {
  iso: string | null;
  weekday: string | null;
}

export interface MonthRow {
  code: string;
  /** The ISO date of the month's first day. */
  first: string;
  /** The month's length, or `null` where the library gave no number. */
  days: number | null;
}

type NativeKind = "none" | "idle" | "refused" | "same" | "differs";

/** The browser's reading of one New Year. */
export interface NativeRow {
  kind: NativeKind;
  /** The browser's ISO date, for `same` and `differs`. */
  iso: string | null;
}

export interface LunarModel {
  years: Record<StripCalendar, NewYear>;
  /** The strip calendar's months, in order; empty when no year was placed. */
  months: MonthRow[];
  /** The code of the strip calendar's leap month, or `null` when it has none. */
  leap: string | null;
  native: Record<StripCalendar, NativeRow>;
  /** The calls to print, in the order they ran. */
  calls: string[];
}

/** GMT's field date for the first day of a year's first month: `""` when it places nothing. */
export function firstOf(
  lib: CalendarLib,
  year: number,
  calendar: StripCalendar,
): string {
  return lib.buildCalendarDateFromYear(year, "M01", 1, calendar);
}

const NATIVE_CALL = (calendar: StripCalendar, year: number): string =>
  `Temporal.PlainDate.from({ calendar: ${literal(calendar)}, year: ${year}, monthCode: "M01", day: 1 }).withCalendar("iso8601").toString()`;

/** The browser's ISO date for a year's New Year, or `null` where its `from` throws. */
export function nativeIso(
  native: NativeTemporal,
  year: number,
  calendar: StripCalendar,
): string | null {
  try {
    return native.PlainDate.from({
      calendar,
      year,
      monthCode: "M01",
      day: 1,
    })
      .withCalendar("iso8601")
      .toString();
  } catch {
    return null;
  }
}

function newYearOf(
  lib: CalendarLib,
  year: number,
  calendar: StripCalendar,
  calls: string[],
): NewYear {
  const first = firstOf(lib, year, calendar);
  calls.push(
    `buildCalendarDateFromYear(${year}, "M01", 1, ${literal(calendar)}); // ${literal(first)}`,
  );
  if (first === "") return { iso: null, weekday: null };
  const iso = lib.convertDateToCalendar(first, "iso8601");
  calls.push(
    `convertDateToCalendar(${literal(first)}, "iso8601"); // ${literal(iso)}`,
  );
  if (iso === "") return { iso: null, weekday: null };
  const weekday = lib.formatDate(iso, LOCALE_OF[calendar], WEEKDAY_OPTIONS);
  calls.push(
    `formatDate(${literal(iso)}, ${literal(LOCALE_OF[calendar])}, ${literal(WEEKDAY_OPTIONS)}); // ${literal(weekday)}`,
  );
  return { iso, weekday: weekday === "" ? null : weekday };
}

/**
 * The calendar's months of one year: from `M01` day 1, stepping a month at a time while the
 * year stays the same. A row's days run to the next month's first day, which for the last
 * month is the next year's first.
 */
export function walkYear(
  lib: CalendarLib,
  year: number,
  calendar: StripCalendar,
  calls: string[],
): MonthRow[] {
  const rows: MonthRow[] = [];
  let first = firstOf(lib, year, calendar);
  if (first === "") return rows;
  for (let step = 0; step < WALK_LIMIT; step += 1) {
    const next = lib.addDate(first, { months: 1 });
    calls.push(
      `addDate(${literal(first)}, { months: 1 }); // ${literal(next)}`,
    );
    const code = lib.parseMonthCodeFromCalendarDate(first);
    calls.push(
      `parseMonthCodeFromCalendarDate(${literal(first)}); // ${literal(code)}`,
    );
    const iso = lib.convertDateToCalendar(first, "iso8601");
    calls.push(
      `convertDateToCalendar(${literal(first)}, "iso8601"); // ${literal(iso)}`,
    );
    let days: number | null = null;
    if (next !== "") {
      days = lib.diffDate(first, next, "days") as number | null;
      calls.push(
        `diffDate(${literal(first)}, ${literal(next)}, "days"); // ${literal(days)}`,
      );
    }
    rows.push({ code, first: iso, days });
    if (next === "") break;
    const nextYear = lib.parseYearFromCalendarDate(next);
    calls.push(
      `parseYearFromCalendarDate(${literal(next)}); // ${literal(nextYear)}`,
    );
    if (nextYear !== String(year)) break;
    first = next;
  }
  return rows;
}

/** The leap month: the code the walk found that ends in `L`, as a string. */
export function leapOf(months: readonly MonthRow[]): string | null {
  return months.find((m) => m.code.endsWith("L"))?.code ?? null;
}

function nativeRowOf(
  native: NativeTemporal | null,
  year: number,
  calendar: StripCalendar,
  gmtIso: string | null,
  calls: string[],
): NativeRow {
  if (native === null) return { kind: "none", iso: null };
  if (!Number.isInteger(year)) return { kind: "idle", iso: null };
  const iso = nativeIso(native, year, calendar);
  calls.push(
    `${NATIVE_CALL(calendar, year)}; // ${literal(iso ?? REFUSED_TEXT)}`,
  );
  if (iso === null) return { kind: "refused", iso: null };
  return { kind: iso === gmtIso ? "same" : "differs", iso };
}

/** Build everything the page draws for one state. */
export function buildModel(
  lib: CalendarLib,
  native: NativeTemporal | null,
  state: LunarState,
): LunarModel {
  const calls: string[] = [];
  const year = yearNumber(state.year);
  const none: NewYear = { iso: null, weekday: null };
  if (!Number.isInteger(year)) {
    const idle: NativeRow = {
      kind: native === null ? "none" : "idle",
      iso: null,
    };
    return {
      years: { chinese: none, dangi: none },
      months: [],
      leap: null,
      native: { chinese: idle, dangi: idle },
      calls,
    };
  }
  const years = {
    chinese: newYearOf(lib, year, "chinese", calls),
    dangi: newYearOf(lib, year, "dangi", calls),
  };
  const months = walkYear(lib, year, state.calendar, calls);
  return {
    years,
    months,
    leap: leapOf(months),
    native: {
      chinese: nativeRowOf(native, year, "chinese", years.chinese.iso, calls),
      dangi: nativeRowOf(native, year, "dangi", years.dangi.iso, calls),
    },
    calls,
  };
}

// ---------------------------------------------------------------------------
// Printed calls, at their widest
// ---------------------------------------------------------------------------

/**
 * The printed calls at their widest: the same lines the mount prints, built by the same
 * functions over a library whose every call takes its longest path and whose walk gives every
 * slot. It is the frame's hidden twin, so the frame holds one height whatever the reader types.
 */
export function callsSizerText(): string {
  const year = "-271821";
  let step = 0;
  const wide = {
    buildCalendarDateFromYear: () => {
      step = 0;
      return `${WIDEST_DATE}[u-ca=chinese]`;
    },
    convertDateToCalendar: () => WIDEST_DATE,
    formatDate: () => "星期六",
    addDate: () => {
      step += 1;
      return `${WIDEST_DATE}[u-ca=chinese]`;
    },
    parseMonthCodeFromCalendarDate: () => "M12L",
    parseYearFromCalendarDate: () => (step < SLOT_COUNT ? year : "-271820"),
    diffDate: () => 30,
  } as unknown as CalendarLib;
  const fake = {
    PlainDate: {
      from: () => ({ withCalendar: () => ({ toString: () => WIDEST_DATE }) }),
    },
  } as NativeTemporal;
  return buildModel(wide, fake, { year, calendar: "chinese" }).calls.join("\n");
}
