import {
  epochDayOfDate,
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../epochDay";
import { plainDateOf } from "../inputChecks";
import type { ComputedCalendar } from "./contract";
import { balanceFixedMonth, fixedMonthsBetween } from "./fixedMonths";
import { readMonthCode } from "./monthCode";

/** Every field of a Julian-family date: twelve months with the Gregorian names and lengths. */
export interface JulianFamilyFields {
  /** Astronomical year: 0 is 1 BCE. */
  year: number;
  /** Ordinal month, 1 to 12. */
  month: number;
  /** `M01` to `M12`; no leap months exist. */
  monthCode: string;
  day: number;
  dayOfYear: number;
  daysInMonth: number;
  daysInYear: number;
  monthsInYear: number;
  inLeapYear: boolean;
}

/** The contract the Julian and Revised Julian calendars share; only February's length varies. */
export interface JulianFamilyCalendar extends ComputedCalendar {
  /** All read fields of the date `epochDay` names. */
  fullFieldsAt(epochDay: number): JulianFamilyFields;
  /** Whether `year` has 366 days. */
  isLeapYear(year: number): boolean;
}

/** Era codes `buildJulianFamilyDateFromEra` accepts: Table 2's `gregory` codes and aliases. */
const ERA_BASE: Readonly<Record<string, "ce" | "bce">> = {
  ce: "ce",
  ad: "ce",
  bce: "bce",
  bc: "bce",
};

/**
 * Read an ISO date string (`plainDateOf`) as a Julian-family date, with its era fields; `null` for
 * anything `plainDateOf` refuses or a date outside Temporal's range.
 */
export function readJulianFamilyDate(
  calendar: JulianFamilyCalendar,
  value: unknown,
): (JulianFamilyFields & { era: "ce" | "bce"; eraYear: number }) | null {
  const date = plainDateOf(value);
  if (date === null) {
    return null;
  }
  const fields = calendar.fullFieldsAt(epochDayOfDate(date));
  const isCommonEra = fields.year >= 1;

  return {
    ...fields,
    era: isCommonEra ? "ce" : "bce",
    eraYear: isCommonEra ? fields.year : 1 - fields.year,
  };
}

/**
 * The ISO date of a Julian-family date given by year, month code and day, or `""` when any part is
 * not an integer or string of the right kind, the month code is not `M01` to `M12`, the day does
 * not exist, or the date is outside Temporal's range.
 */
export function buildJulianFamilyDateFromYear(
  calendar: JulianFamilyCalendar,
  year: unknown,
  monthCode: unknown,
  day: unknown,
): string {
  if (!Number.isInteger(year) || !Number.isInteger(day)) {
    return "";
  }
  const parts = readMonthCode(monthCode);
  if (parts === null || parts.isLeap || parts.number > 12) {
    return "";
  }
  const y = year as number;
  const d = day as number;
  if (d < 1 || d > calendar.daysInMonth(y, parts.number)) {
    return "";
  }
  const epochDay = calendar.epochDayOf(y, parts.number, d);
  if (epochDay < MIN_EPOCH_DAY || epochDay > MAX_EPOCH_DAY) {
    return "";
  }

  return isoDateString(epochDay);
}

/**
 * As `buildJulianFamilyDateFromYear`, from an era (`ce`, `ad`, `bce`, `bc`, lowercase) and an era
 * year; `1 - eraYear` is the year for a `bce` era. The era year is not range-checked.
 */
export function buildJulianFamilyDateFromEra(
  calendar: JulianFamilyCalendar,
  era: unknown,
  eraYear: unknown,
  monthCode: unknown,
  day: unknown,
): string {
  if (typeof era !== "string" || !Number.isInteger(eraYear)) {
    return "";
  }
  const base = Object.hasOwn(ERA_BASE, era) ? ERA_BASE[era] : undefined;
  if (base === undefined) {
    return "";
  }
  const n = eraYear as number;

  return buildJulianFamilyDateFromYear(
    calendar,
    base === "ce" ? n : 1 - n,
    monthCode,
    day,
  );
}

/** Month code to ordinal for the twelve-month calendars; any other code is a `RangeError`. */
export function ordinalOfJulianFamilyMonthCode(
  calendarName: string,
  monthCode: string,
): number {
  const parts = readMonthCode(monthCode);
  if (parts === null || parts.isLeap || parts.number > 12) {
    throw new RangeError(`Invalid ${calendarName} month code: ${monthCode}`);
  }

  return parts.number;
}

/** `balanceMonth` for twelve months a year: carries an out-of-range month into the year. */
export function balanceJulianFamilyMonth(
  year: number,
  month: number,
): { year: number; month: number } {
  return balanceFixedMonth(12, year, month);
}

/** `monthsBetween` for twelve months a year, on `12y + m - 1`. */
export function julianFamilyMonthsBetween(
  year0: number,
  month0: number,
  year1: number,
  month1: number,
): number {
  return fixedMonthsBetween(12, year0, month0, year1, month1);
}
