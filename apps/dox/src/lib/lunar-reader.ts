/**
 * One reader per lunisolar calendar, over the library: a year's months, the fields of a date and
 * the date of a month code and day. The tools hold no leap rule and no month table; they ask a
 * reader, and every call it makes is printed as `call; // result` when the caller passes a
 * `calls` list (`null` prints nothing).
 *
 * `walkMonths` is the one month walk. A calendar supplies its steps (the first day, the next
 * month, a date's code, its ISO date, a month's length, a date's year) and the loop stops where
 * the year changes. `system` calendars call the plain calendar functions on RFC 9557 strings;
 * `calendrical` calendars call their adapter, and their ISO date is their own form.
 *
 * Light: the library comes in as an argument. The leap marker is the library's own: a month code
 * that ends in `L`, compared as a string.
 */
import type { CalendarLib } from "./calendar-lib";
import type { LunisolarCalendar } from "./calendar-systems";
import { unhandledKind } from "./calendrical-calendars";
import type { RepeatedDay } from "./calendrical-adapter-types";
import type { CalendricalAdapter, CalendricalLib } from "./calendrical-lib";
import { literal, printed } from "./literal";
import { lunarRow, type LunarCalendarId } from "./lunar-calendars";
import type { LunarLib } from "./lunar-lib";
import { civilDays, printedDaySteps } from "./lunar-printed-steps";
import { yearNumber } from "./year-input";

/** The rows a month strip always draws: the most months a lunisolar year has. */
export const SLOT_COUNT = 13;

/** The walk stops here even if a year kept going, so a bad library cannot loop it. */
const WALK_LIMIT = 24;

export interface LunarFields {
  year: number;
  monthCode: string;
  day: number;
  /** Which of two days with this number, in a calendar that prints a number twice. */
  repeatedDay?: RepeatedDay | null;
}
/** `written` is the calendar's own form: an RFC 9557 string for "system", the ISO date for "calendrical". */
export interface LunarReading extends LunarFields {
  written: string;
}
export interface MonthRow {
  year: number;
  code: string;
  /** The ISO date of the month's first day. */
  first: string;
  /** The month's length, or `null` where the library gave no number. */
  days: number | null;
  /** True for the year's first month, leap or not. */
  startsYear: boolean;
}
export interface LunarReader {
  readonly id: LunarCalendarId;
  /** The calendar's months of one year, at most SLOT_COUNT; [] where the library places none. */
  months(year: number, calls: string[]): MonthRow[];
  /** null when the library refuses the date. */
  fieldsOf(iso: string, calls: string[] | null): LunarReading | null;
  /** "" when the year has no such day: an answer, not an error. */
  dateOf(fields: LunarFields, calls: string[] | null): string;
}

export { printed };

/** The leap marker, as the library writes it: the month code ends in `L`. */
export function isLeapCode(code: string): boolean {
  return code.endsWith("L");
}

/**
 * What a Tibetan or Mongolian almanac calls a leap month: it prints it under the number of the
 * month after it, so `M04L` is the leap 5th month and `M00L` the leap 1st.
 */
export function almanacLeapName(code: string): string {
  const printed = (Number(code.slice(1, -1)) % 12) + 1;
  const suffix = ["st", "nd", "rd"][printed - 1] ?? "th";
  return `leap ${printed}${suffix} month`;
}

/** A compared month's name for its leap month, for the two calendars an almanac numbers ahead. */
export const printedLeap = (
  calendar: string,
  code: string,
): { leapName?: string } =>
  (calendar === "tibetan" || calendar === "mongolian") && isLeapCode(code)
    ? { leapName: `the almanac's ${almanacLeapName(code)}` }
    : {};

/** Both names of a leap month, or nothing for an ordinary one. */
export const almanacLeapLine = (code: string): string =>
  isLeapCode(code)
    ? ` The almanac's ${almanacLeapName(code)}; code ${code}.`
    : "";

/** The leap month: the code the walk found that is a leap code, as a string. */
export function leapOf(months: readonly MonthRow[]): string | null {
  return months.find((m) => isLeapCode(m.code))?.code ?? null;
}

/** What a calendar does at each step of the walk; every date is in the calendar's own form. */
export interface WalkSteps {
  first(year: number, calls: string[]): string;
  next(from: string, calls: string[]): string;
  code(date: string, calls: string[]): string;
  /** The ISO date of a date. */
  iso(date: string, calls: string[]): string;
  days(from: string, next: string, calls: string[]): number | null;
  yearOf(date: string, calls: string[]): string;
  /** The length of the calendar's last month, which has no next month to count to. */
  daysToEnd?(from: string, calls: string[]): number | null;
}

/**
 * The calendar's months of one year: from the year's first day, stepping a month at a time while the year
 * stays the same. A row's days run to the next month's first day, which for the last month is the
 * next year's first.
 */
function walkMonths(
  steps: WalkSteps,
  year: number,
  calls: string[],
): MonthRow[] {
  const rows: MonthRow[] = [];
  let first = steps.first(year, calls);
  if (first === "") return rows;
  for (let step = 0; step < WALK_LIMIT; step += 1) {
    const next = steps.next(first, calls);
    const code = steps.code(first, calls);
    const iso = steps.iso(first, calls);
    const days =
      next === ""
        ? (steps.daysToEnd?.(first, calls) ?? null)
        : steps.days(first, next, calls);
    rows.push({ year, code, first: iso, days, startsYear: step === 0 });
    if (next === "") break;
    if (steps.yearOf(next, calls) !== String(year)) break;
    first = next;
  }
  return rows;
}

// ---------------------------------------------------------------------------
// system: the plain calendar functions on RFC 9557 strings
// ---------------------------------------------------------------------------

/** GMT's field date for the first day of a year's first month: `""` when it places nothing. */
export function firstOf(
  lib: CalendarLib,
  year: number,
  calendar: LunisolarCalendar,
): string {
  return lib.buildCalendarDateFromYear(year, "M01", 1, calendar);
}

function systemSteps(lib: CalendarLib, id: LunisolarCalendar): WalkSteps {
  return {
    first: (year) => firstOf(lib, year, id),
    next(from, calls) {
      const next = lib.addDate(from, { months: 1 });
      printed(calls, `addDate(${literal(from)}, { months: 1 })`, next);
      return next;
    },
    code(date, calls) {
      const code = lib.parseMonthCodeFromCalendarDate(date);
      printed(calls, `parseMonthCodeFromCalendarDate(${literal(date)})`, code);
      return code;
    },
    iso(date, calls) {
      const iso = lib.convertDateToCalendar(date, "iso8601");
      printed(calls, `convertDateToCalendar(${literal(date)}, "iso8601")`, iso);
      return iso;
    },
    days(from, next, calls) {
      const days = lib.diffDate(from, next, "days") as number | null;
      printed(
        calls,
        `diffDate(${literal(from)}, ${literal(next)}, "days")`,
        days,
      );
      return days;
    },
    yearOf(date, calls) {
      const year = lib.parseYearFromCalendarDate(date);
      printed(calls, `parseYearFromCalendarDate(${literal(date)})`, year);
      return year;
    },
  };
}

/** The reader of a `system` calendar: the Finder, which holds only the plain functions, calls this. */
export function systemReader(
  lib: CalendarLib,
  id: LunisolarCalendar,
): LunarReader {
  const steps = systemSteps(lib, id);
  return {
    id,
    months: (year, calls) => walkMonths(steps, year, calls),
    fieldsOf(iso, calls) {
      const written = lib.convertDateToCalendar(iso, id);
      printed(
        calls,
        `convertDateToCalendar(${literal(iso)}, ${literal(id)})`,
        written,
      );
      if (written === "") return null;
      const read = (name: string, call: (value: string) => string): string => {
        const value = call(written);
        printed(calls, `${name}(${literal(written)})`, value);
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
      return { written, year, monthCode, day };
    },
    dateOf(fields, calls) {
      const built = lib.buildCalendarDateFromYear(
        fields.year,
        fields.monthCode,
        fields.day,
        id,
      );
      printed(
        calls,
        `buildCalendarDateFromYear(${fields.year}, ${literal(fields.monthCode)}, ${fields.day}, ${literal(id)})`,
        built,
      );
      if (built === "") return "";
      const iso = lib.convertDateToCalendar(built, "iso8601");
      printed(
        calls,
        `convertDateToCalendar(${literal(built)}, "iso8601")`,
        iso,
      );
      return iso;
    },
  };
}

// ---------------------------------------------------------------------------
// calendrical: the adapter, whose ISO date is the calendar's own form
// ---------------------------------------------------------------------------

export type LunisolarAdapter = Extract<
  CalendricalAdapter,
  {
    kind:
      | "lunisolarMonth"
      | "lunisolarFortnight"
      | "buddhistFortnight"
      | "lunisolarPrintedDay";
  }
>;

/** The fields of a date as the adapter read them, and the call that read them. */
interface Read {
  year: string;
  monthCode: string;
  day: string;
  repeatedDay?: RepeatedDay | null;
}

/** The adapter's reading of a date, or `null` where it refused. */
function readOf(
  adapter: LunisolarAdapter,
  iso: string,
  calls: string[] | null,
): Read | null {
  const reading = adapter.read(iso);
  if (reading.kind === "refused") {
    printed(calls, reading.call, "");
    return null;
  }
  const value = (key: string) =>
    reading.fields.find((f) => f.key === key)?.value ?? "";
  const read: Read = {
    year: value("year"),
    monthCode: value("monthCode"),
    day: value("day"),
  };
  if (adapter.kind === "lunisolarPrintedDay") {
    const which = value("repeatedDay");
    read.repeatedDay = which === "first" || which === "second" ? which : null;
  }
  printed(calls, reading.call, read);
  return read;
}

function calendricalSteps(
  adapter: LunisolarAdapter,
  plain: CalendricalLib["plain"],
  lastDay: string | undefined,
): WalkSteps {
  // Each date is read once and the reading serves its code and, as the next date, its year.
  const reads = new Map<string, Read | null>();
  const readOnce = (iso: string, calls: string[]): Read | null => {
    if (!reads.has(iso)) reads.set(iso, readOf(adapter, iso, calls));
    return reads.get(iso) ?? null;
  };
  return {
    first(year, calls) {
      reads.clear();
      const { call, result } = adapter.buildFromYear(year, "M01", 1);
      printed(calls, call, result);
      return result;
    },
    next(from, calls) {
      const { call, result } = adapter.add(from, { months: 1 }, "constrain");
      printed(calls, call, result);
      return result;
    },
    code: (date, calls) => readOnce(date, calls)?.monthCode ?? "",
    iso: (date) => date,
    days: (from, next, calls) => civilDays(plain, from, next, calls),
    yearOf: (date, calls) => readOnce(date, calls)?.year ?? "",
    ...(lastDay === undefined
      ? {}
      : {
          daysToEnd(from: string, calls: string[]): number | null {
            const between = civilDays(plain, from, lastDay, calls);
            return between === null ? null : between + 1;
          },
        }),
  };
}

/** The reader of a calendrical calendar; a tool that has only the calendrical library calls this. */
export function calendricalReader(
  id: LunarCalendarId,
  adapter: LunisolarAdapter,
  plain: CalendricalLib["plain"],
): LunarReader {
  const steps =
    adapter.kind === "lunisolarPrintedDay"
      ? printedDaySteps(adapter, plain)
      : calendricalSteps(adapter, plain, lunarRow(id).lastDay);
  return {
    id,
    months: (year, calls) => walkMonths(steps, year, calls),
    fieldsOf(iso, calls) {
      const read = readOf(adapter, iso, calls);
      if (read === null) return null;
      const year = yearNumber(read.year);
      const day = yearNumber(read.day);
      if (!Number.isInteger(year) || !Number.isInteger(day)) return null;
      const { monthCode, repeatedDay } = read;
      return {
        written: iso,
        year,
        monthCode,
        day,
        ...(repeatedDay === undefined ? {} : { repeatedDay }),
      };
    },
    dateOf(fields, calls) {
      const { call, result } = adapter.buildFromYear(
        fields.year,
        fields.monthCode,
        fields.day,
        fields.repeatedDay,
      );
      printed(calls, call, result);
      return result;
    },
  };
}

/** The reader of a calendar, chosen by the registry's `source`. */
export function lunarReader(lib: LunarLib, id: LunarCalendarId): LunarReader {
  const row = lunarRow(id);
  switch (row.source) {
    case "system":
      return systemReader(lib.calendar, row.id);
    case "calendrical":
      return calendricalReader(
        id,
        lib.calendrical.adapters[row.id],
        lib.calendrical.plain,
      );
    default:
      return unhandledKind(row);
  }
}
