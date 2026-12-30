/**
 * Pure readers and probes every crescent tool shares. Each takes the loaded library, or the part
 * of it that it calls, first and returns the calls it made as printed.
 */
import { UMALQURA_LAST_YEAR } from "~/data/calendar-ranges";
import type {
  CrescentCriterion,
  CrescentMonthStart,
  IslamicCrescentCalendarDate,
} from "@northguild/gmt/types";
import { CRESCENT_EXAMPLES } from "~/data/crescent-examples";
import type { CalendricalCall } from "./calendrical-adapter-types";
import { printedCall } from "./call-probes";
import {
  fieldsOf,
  fieldValue,
  withField,
  type CrescentExample,
  type CrescentField,
} from "./crescent-fields";
import type { CrescentLib } from "./crescent-lib";
import { readersDate } from "./year-input";

/** The caller's supplied starts, as the library takes them; none are passed for `undefined`. */
type MonthStarts = readonly CrescentMonthStart[] | undefined;

/** The options of a call: none, unless the caller has starts to pass. */
const optionsOf = (monthStarts: MonthStarts) =>
  monthStarts === undefined ? undefined : { monthStarts };

/** A printed call writes the options only when the call was given some. */
const printedArgs = (
  args: readonly unknown[],
  options: { monthStarts: readonly CrescentMonthStart[] } | undefined,
): readonly unknown[] => (options === undefined ? args : [...args, options]);

/** The ISO date of the first day of a month, `""` where the library gives none. */
export function startOf(
  lib: Pick<CrescentLib, "crescent">,
  criterion: CrescentCriterion,
  year: number,
  code: string,
  monthStarts?: MonthStarts,
): { start: string; call: CalendricalCall } {
  const options = optionsOf(monthStarts);
  const start = lib.crescent.buildDateFromIslamicCrescentCalendarYear(
    year,
    code,
    1,
    criterion,
    options,
  );
  return {
    start,
    call: printedCall(
      "buildDateFromIslamicCrescentCalendarYear",
      printedArgs([year, code, 1, criterion], options),
      start,
    ),
  };
}

/** An ISO date in the crescent calendar, `null` where the library gives none. */
export function readDay(
  lib: Pick<CrescentLib, "crescent">,
  criterion: CrescentCriterion,
  iso: string,
  monthStarts?: MonthStarts,
): { date: IslamicCrescentCalendarDate | null; call: CalendricalCall } {
  const options = optionsOf(monthStarts);
  const date = lib.crescent.convertDateToIslamicCrescentCalendar(
    iso,
    criterion,
    options,
  );
  return {
    date,
    call: printedCall(
      "convertDateToIslamicCrescentCalendar",
      printedArgs([iso, criterion], options),
      date,
    ),
  };
}

/**
 * The first day of a month in one of Temporal's Islamic calendars, as an ISO date. `null` for Umm
 * al-Qura after its table ends, where the answer would be another calendar's.
 */
export function calendarStartOf(
  lib: Pick<CrescentLib, "buildCalendarDateFromYear">,
  id: "islamic-umalqura" | "islamic-civil",
  year: number,
  code: string,
): { start: string; call: CalendricalCall } | null {
  if (id === "islamic-umalqura" && year > UMALQURA_LAST_YEAR) return null;
  const args = [year, code, 1, id] as const;
  const built = lib.buildCalendarDateFromYear(...args);
  return {
    start: built.split("[")[0]!,
    call: printedCall("buildCalendarDateFromYear", args, built),
  };
}

/**
 * The crescent year of the reader's date, by the example a tool opens with; `""` outside the
 * calendar's years.
 */
export function readersCrescentYear(
  lib: Pick<CrescentLib, "crescent">,
): string {
  const year = readDay(lib, CRESCENT_EXAMPLES[0]!.criterion, readersDate()).date
    ?.year;
  return year === undefined ? "" : String(year);
}

/** The month after a month. */
export function nextMonth(
  year: number,
  code: string,
): { year: number; code: string } {
  const month = Number(code.slice(1));
  return month === 12
    ? { year: year + 1, code: "M01" }
    : { year, code: `M${String(month + 1).padStart(2, "0")}` };
}

/** The month before a month. */
export function previousMonth(
  year: number,
  code: string,
): { year: number; code: string } {
  const month = Number(code.slice(1));
  return month === 1
    ? { year: year - 1, code: "M12" }
    : { year, code: `M${String(month - 1).padStart(2, "0")}` };
}

/** The days from `a` to `b`, `null` where the library reads no such dates. */
export function daysApart(
  lib: Pick<CrescentLib, "plain">,
  a: string,
  b: string,
): { days: number | null; call: CalendricalCall } {
  const days = lib.plain.diffDate(a, b, "days") as number | null;
  return { days, call: printedCall("diffDate", [a, b, "days"], days) };
}

/** A date inside the calendar's range, so only the criterion can leave it without an answer. */
export const PROBE_DATE = "2026-02-19";

/**
 * `"refused"` is a value the library does not take. `"no-date"` is one that leaves no date, either
 * because no month can start by it or because the library does not take it: an altitude or an
 * elongation can be either, and the library does not say which.
 */
interface RefusedField {
  field: CrescentField;
  reason: "refused" | "no-date";
  calls: CalendricalCall[];
}

const THRESHOLDS: readonly CrescentField[] = ["altitude", "elongation"];

/**
 * The field that leaves a criterion without a date. Each field that differs from the example gets
 * the example's value back, one at a time; the first that brings a date is the one. A frame, place
 * or zone is refused when it also leaves the untouched example without a date, and otherwise only
 * its combination with the other values has none.
 *
 * `null` when the criterion has a date, or no single field explains why it has none.
 */
export function refusedField(
  lib: Pick<CrescentLib, "crescent">,
  criterion: CrescentCriterion,
  example: CrescentExample,
): RefusedField | null {
  const ask = (tried: CrescentCriterion) => readDay(lib, tried, PROBE_DATE);
  if (ask(criterion).date !== null) return null;
  for (const field of fieldsOf(example.criterion)) {
    const given = fieldValue(criterion, field);
    const own = fieldValue(example.criterion, field);
    if (given === undefined || own === undefined || given === own) continue;
    const restored = ask(withField(criterion, field, own));
    if (restored.date === null) continue;
    if (THRESHOLDS.includes(field)) {
      return { field, reason: "no-date", calls: [restored.call] };
    }
    const alone = ask(withField(example.criterion, field, given));
    return {
      field,
      reason: alone.date === null ? "refused" : "no-date",
      calls: [restored.call, alone.call],
    };
  }
  return null;
}
