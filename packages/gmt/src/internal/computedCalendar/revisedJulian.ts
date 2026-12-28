/*
 * The Revised Julian calendar: the calendar the 1923 Constantinople congress adopted, as described
 * in M. Milanković, "Das Ende des julianischen Kalenders und der neue Kalender der orientalischen
 * Kirchen", Astronomische Nachrichten 220 (23), 379-384, 1924, doi:10.1002/asna.19232202303.
 *
 * - The months keep their number of days; February has 29 days in a leap year.
 * - A common year has 365 days, a leap year 366; a year divisible by 4 is leap, except the
 *   centurial years.
 * - A centurial year is leap iff the year mod 900 is 200 or 600.
 * - The day count is anchored at RJ 1923-10-14 = ISO 1923-10-14 (an oracle row, not a branch in
 *   code). The rows are derived from the leap rule and checked by a day walk from that anchor.
 *
 * GMT applies the rules proleptically before 1923 (GMT rule): January 1 years, year 0 = 1 BCE.
 * Year 0 is not leap here (0 is centurial and `mod(0, 900)` is 0), unlike Julian and Gregorian.
 *
 * GMT computes this calendar itself because no CLDR id exists for it (an owner-approved exception to
 * the rule that GMT does not compute dates CLDR names). A CLDR type every engine accepts would retire it; the `revised-julian` canary row
 * watches for that.
 */
import {
  balanceJulianFamilyMonth,
  julianFamilyMonthsBetween,
  ordinalOfJulianFamilyMonthCode,
  type JulianFamilyCalendar,
  type JulianFamilyFields,
} from "./julianFamily";
import { MAX_EPOCH_DAY, MIN_EPOCH_DAY } from "../epochDay";
import { clampDay } from "./clampDay";
import { monthCodeKey } from "./monthCode";

const floor = Math.floor;
const mod = (a: number, b: number): number => a - b * floor(a / b);

/** Epoch day of Revised Julian 0-03-01, which is also ISO 0000-03-01. */
const E_RJ = -719_468;
/** Leap days before March 1 of March-based year `y`, counted from year 0. */
const leapDaysBefore = (y: number): number =>
  floor(y / 4) -
  floor(y / 100) +
  floor((y + 300) / 900) +
  floor((y + 700) / 900);
/** Days from March 1 of year 0 to March 1 of year `y`. */
const start = (y: number): number => 365 * y + leapDaysBefore(y);
/** Days in 900 years (328,718): 900 * 365 plus 218 leap days. */
const CYCLE = /* @__PURE__ */ start(900);
const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

/** The leap rule: every fourth year, centurial years only when `mod(year, 900)` is 200 or 600. */
export function isRevisedJulianLeapYear(year: number): boolean {
  if (year % 4 !== 0) return false;
  if (year % 100 !== 0) return true;
  const r = mod(year, 900);

  return r === 200 || r === 600;
}

/** 31, 28 or 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31 days for `month` 1 to 12. */
export function revisedJulianDaysInMonth(year: number, month: number): number {
  return month === 2 && isRevisedJulianLeapYear(year)
    ? 29
    : (MONTH_LENGTHS[month - 1] as number);
}

/** The epoch day of Revised Julian `year`, `month`, `day`; the day is already in range. */
export function revisedJulianEpochDayOf(
  year: number,
  month: number,
  day: number,
): number {
  const y = month <= 2 ? year - 1 : year;
  const m = month <= 2 ? month + 9 : month - 3;

  return E_RJ + start(y) + floor((153 * m + 2) / 5) + day - 1;
}

/**
 * Every Revised Julian field of the date `epochDay` names.
 * @throws RangeError outside `MIN_EPOCH_DAY` to `MAX_EPOCH_DAY` (TC39 `ISODateWithinLimits`)
 */
export function revisedJulianFieldsAt(epochDay: number): JulianFamilyFields {
  if (!(epochDay >= MIN_EPOCH_DAY && epochDay <= MAX_EPOCH_DAY)) {
    throw new RangeError(`Outside Temporal's range: ${epochDay}`);
  }
  const n = epochDay - E_RJ;
  const c = floor(n / CYCLE);
  const r = n - CYCLE * c;
  let y = floor((900 * r) / CYCLE);
  if (start(y + 1) <= r) y += 1;
  else if (start(y) > r) y -= 1;
  const d = r - start(y);
  const m = floor((5 * d + 2) / 153);
  const day = d - floor((153 * m + 2) / 5) + 1;
  const month = m < 10 ? m + 3 : m - 9;
  const year = 900 * c + y + (month <= 2 ? 1 : 0);
  const inLeapYear = isRevisedJulianLeapYear(year);

  return {
    year,
    month,
    monthCode: `M${String(month).padStart(2, "0")}`,
    day,
    dayOfYear: epochDay - revisedJulianEpochDayOf(year, 1, 1) + 1,
    daysInMonth: revisedJulianDaysInMonth(year, month),
    daysInYear: inLeapYear ? 366 : 365,
    monthsInYear: 12,
    inLeapYear,
  };
}

/** The Revised Julian calendar for the shared add and until algorithms; every member is O(1). */
export const REVISED_JULIAN_CALENDAR: JulianFamilyCalendar =
  /* @__PURE__ */ Object.freeze({
    firstEpochDay: MIN_EPOCH_DAY,
    lastEpochDay: MAX_EPOCH_DAY,
    fullFieldsAt: revisedJulianFieldsAt,
    isLeapYear: isRevisedJulianLeapYear,
    fieldsAt(epochDay: number) {
      const { year, month, monthCode, day } = revisedJulianFieldsAt(epochDay);

      return { year, month, monthCode, day };
    },
    ordinalOfMonthCode: (_year: number, monthCode: string) =>
      ordinalOfJulianFamilyMonthCode("Revised Julian", monthCode),
    monthCodeKey,
    daysInMonth: revisedJulianDaysInMonth,
    regulateDay: /* @__PURE__ */ clampDay(revisedJulianDaysInMonth),
    epochDayOf: revisedJulianEpochDayOf,
    balanceMonth: balanceJulianFamilyMonth,
    monthsBetween: julianFamilyMonthsBetween,
  });
