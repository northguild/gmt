/*
 * The Armenian calendar as GMT uses it: twelve months of 30 days (`M01` to `M12`), then `M13` with
 * 5 days, so every year has 365 days and there is no leap year. Years are arithmetic and
 * proleptic: year 1 began on ISO 0552-07-13 (11 July 552 Julian), and year 0 and negative years run
 * back from it. One Armenian day is one ISO civil day, so the core maps epoch days
 * (`internal/epochDay.ts`) both ways with closed formulas: no table and no loop.
 *
 * Sources: Reingold & Dershowitz, Calendrical Calculations 4th ed. section 1.11 (`armenian-epoch`,
 * `fixed-from-armenian`, `armenian-from-fixed`); Dulaurier 1859 for the epoch. Numbers compared, no
 * code copied.
 *
 * GMT computes this calendar itself because no CLDR id exists for it (an owner-approved exception
 * to the rule that GMT does not compute dates CLDR names). A CLDR `armenian` type that every
 * engine accepts would retire it (requested in CLDR-19966); the calendar-id canary watches for that.
 */
import type { ComputedCalendar } from "./contract";
import {
  epochDayOfDate,
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../epochDay";
import { plainDateOf } from "../inputChecks";
import { balanceFixedMonth, fixedMonthsBetween } from "./fixedMonths";
import { clampDay } from "./clampDay";
import { monthCodeKey, readMonthCode } from "./monthCode";

const floor = Math.floor;
const DAYS_IN_YEAR = 365;
const DAYS_IN_MONTH = 30;
const MONTHS_IN_YEAR = 13;
const EPAGOMENAL_DAYS = 5;

/** Epoch day of Armenian 1 M01 1 (ISO 0552-07-13; R.D. 201443 in Calendrical Calculations). */
export const ARMENIAN_EPOCH_DAY = -517_720;

/** Every field of an Armenian date. */
export interface ArmenianFields {
  /** Arithmetic year: 1 began on ISO 0552-07-13; 0 and negative years run back from it. */
  year: number;
  /** Ordinal month, 1 to 13. */
  month: number;
  /** `M01` to `M13`; no leap months exist. */
  monthCode: string;
  day: number;
  dayOfYear: number;
  daysInMonth: number;
  daysInYear: 365;
  monthsInYear: 13;
  inLeapYear: false;
}

/** 30 for months 1 to 12, 5 for month 13. */
export function armenianDaysInMonth(_year: number, month: number): number {
  return month === MONTHS_IN_YEAR ? EPAGOMENAL_DAYS : DAYS_IN_MONTH;
}

/** The epoch day of Armenian `year`, `month`, `day`; the day is already in range. */
export function armenianEpochDayOf(
  year: number,
  month: number,
  day: number,
): number {
  return (
    ARMENIAN_EPOCH_DAY +
    DAYS_IN_YEAR * (year - 1) +
    DAYS_IN_MONTH * (month - 1) +
    day -
    1
  );
}

/**
 * Every Armenian field of the date `epochDay` names.
 * @throws RangeError outside `MIN_EPOCH_DAY` to `MAX_EPOCH_DAY` (TC39 `ISODateWithinLimits`)
 */
export function armenianFieldsAt(epochDay: number): ArmenianFields {
  if (!(epochDay >= MIN_EPOCH_DAY && epochDay <= MAX_EPOCH_DAY)) {
    throw new RangeError(`Outside Temporal's range: ${epochDay}`);
  }
  const n = epochDay - ARMENIAN_EPOCH_DAY;
  const year = floor(n / DAYS_IN_YEAR) + 1;
  const r = n - DAYS_IN_YEAR * (year - 1);
  const month = floor(r / DAYS_IN_MONTH) + 1;

  return {
    year,
    month,
    monthCode: `M${String(month).padStart(2, "0")}`,
    day: r - DAYS_IN_MONTH * (month - 1) + 1,
    dayOfYear: r + 1,
    daysInMonth: armenianDaysInMonth(year, month),
    daysInYear: DAYS_IN_YEAR,
    monthsInYear: MONTHS_IN_YEAR,
    inLeapYear: false,
  };
}

/** Month code to ordinal; every year has `M01` to `M13`, so `overflow` never changes the answer. */
function ordinalOfArmenianMonthCode(monthCode: string): number {
  const parts = readMonthCode(monthCode);
  if (parts === null || parts.isLeap || parts.number > MONTHS_IN_YEAR) {
    throw new RangeError(`Invalid Armenian month code: ${monthCode}`);
  }

  return parts.number;
}

/** The Armenian calendar for the shared add and until algorithms; every member is O(1). */
export const ARMENIAN_CALENDAR: ComputedCalendar & {
  fullFieldsAt(epochDay: number): ArmenianFields;
} = /* @__PURE__ */ Object.freeze({
  firstEpochDay: MIN_EPOCH_DAY,
  lastEpochDay: MAX_EPOCH_DAY,
  fullFieldsAt: armenianFieldsAt,
  fieldsAt(epochDay: number) {
    const { year, month, monthCode, day } = armenianFieldsAt(epochDay);

    return { year, month, monthCode, day };
  },
  ordinalOfMonthCode: (_year: number, monthCode: string) =>
    ordinalOfArmenianMonthCode(monthCode),
  monthCodeKey,
  daysInMonth: armenianDaysInMonth,
  regulateDay: /* @__PURE__ */ clampDay(armenianDaysInMonth),
  epochDayOf: armenianEpochDayOf,
  balanceMonth: (year: number, month: number) =>
    balanceFixedMonth(MONTHS_IN_YEAR, year, month),
  monthsBetween: (
    year0: number,
    month0: number,
    year1: number,
    month1: number,
  ) => fixedMonthsBetween(MONTHS_IN_YEAR, year0, month0, year1, month1),
});

/**
 * Read an ISO date string (`plainDateOf`) as an Armenian date; `null` for anything `plainDateOf`
 * refuses or a date outside Temporal's range.
 */
export function readArmenianDate(value: unknown): ArmenianFields | null {
  const date = plainDateOf(value);

  return date === null ? null : armenianFieldsAt(epochDayOfDate(date));
}

/**
 * The ISO date of an Armenian date given by year, month code and day, or `""` when the year or day
 * is not an integer, the month code is not `M01` to `M13`, the day does not exist, or the date is
 * outside Temporal's range.
 */
export function buildArmenianDateFromYear(
  year: unknown,
  monthCode: unknown,
  day: unknown,
): string {
  if (!Number.isInteger(year) || !Number.isInteger(day)) {
    return "";
  }
  const parts = readMonthCode(monthCode);
  if (parts === null || parts.isLeap || parts.number > MONTHS_IN_YEAR) {
    return "";
  }
  const y = year as number;
  const d = day as number;
  if (d < 1 || d > armenianDaysInMonth(y, parts.number)) {
    return "";
  }
  const epochDay = armenianEpochDayOf(y, parts.number, d);
  if (epochDay < MIN_EPOCH_DAY || epochDay > MAX_EPOCH_DAY) {
    return "";
  }

  return isoDateString(epochDay);
}
