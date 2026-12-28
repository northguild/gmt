/*
 * The Julian calendar as GMT uses it: proleptic (the same rules before 8 CE), years start on
 * January 1, and years are astronomical (year 0 is 1 BCE). One Julian day is one ISO civil day, so
 * the core maps epoch days (`internal/epochDay.ts`) both ways.
 *
 * "Julian Date" and "Julian Day" (the IAU day count) live in `internal/julianDate.ts` and are
 * unrelated to this calendar.
 *
 * GMT computes this calendar itself because no CLDR id exists for it (an owner-approved exception to
 * the rule that GMT does not compute dates CLDR names). A CLDR `julian` type that every engine accepts would retire it; the calendar-id
 * canary watches for that.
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
/** Epoch day of Julian 0-03-01: a March-based year puts the leap day last. */
const E0 = -719_470;
const DAYS_IN_FOUR_YEARS = 1461;
/** Days in each month of a common year, January first. */
const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

/** Every fourth year, negative and zero included, with no centurial exception. */
export function isJulianLeapYear(year: number): boolean {
  return year % 4 === 0;
}

/** 31, 28 or 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31 days for `month` 1 to 12. */
export function julianDaysInMonth(year: number, month: number): number {
  return month === 2 && isJulianLeapYear(year)
    ? 29
    : (MONTH_LENGTHS[month - 1] as number);
}

/** The epoch day of Julian `year`, `month`, `day`; the day is already in range. */
export function julianEpochDayOf(
  year: number,
  month: number,
  day: number,
): number {
  const y = month <= 2 ? year - 1 : year;
  const m = month <= 2 ? month + 9 : month - 3;

  return E0 + 365 * y + floor(y / 4) + floor((153 * m + 2) / 5) + day - 1;
}

/**
 * Every Julian field of the date `epochDay` names.
 * @throws RangeError outside `MIN_EPOCH_DAY` to `MAX_EPOCH_DAY` (TC39 `ISODateWithinLimits`)
 */
export function julianFieldsAt(epochDay: number): JulianFamilyFields {
  if (!(epochDay >= MIN_EPOCH_DAY && epochDay <= MAX_EPOCH_DAY)) {
    throw new RangeError(`Outside Temporal's range: ${epochDay}`);
  }
  const n = epochDay - E0;
  const cycle = floor(n / DAYS_IN_FOUR_YEARS);
  const r = n - DAYS_IN_FOUR_YEARS * cycle;
  const k = Math.min(floor(r / 365), 3);
  const d = r - 365 * k;
  const m = floor((5 * d + 2) / 153);
  const day = d - floor((153 * m + 2) / 5) + 1;
  const month = m < 10 ? m + 3 : m - 9;
  const year = 4 * cycle + k + (month <= 2 ? 1 : 0);
  const inLeapYear = isJulianLeapYear(year);

  return {
    year,
    month,
    monthCode: `M${String(month).padStart(2, "0")}`,
    day,
    dayOfYear: epochDay - julianEpochDayOf(year, 1, 1) + 1,
    daysInMonth: julianDaysInMonth(year, month),
    daysInYear: inLeapYear ? 366 : 365,
    monthsInYear: 12,
    inLeapYear,
  };
}

/** The Julian calendar for the shared add and until algorithms; every member is O(1). */
export const JULIAN_CALENDAR: JulianFamilyCalendar =
  /* @__PURE__ */ Object.freeze({
    firstEpochDay: MIN_EPOCH_DAY,
    lastEpochDay: MAX_EPOCH_DAY,
    fullFieldsAt: julianFieldsAt,
    isLeapYear: isJulianLeapYear,
    fieldsAt(epochDay: number) {
      const { year, month, monthCode, day } = julianFieldsAt(epochDay);

      return { year, month, monthCode, day };
    },
    ordinalOfMonthCode: (_year: number, monthCode: string) =>
      ordinalOfJulianFamilyMonthCode("Julian", monthCode),
    monthCodeKey,
    daysInMonth: julianDaysInMonth,
    regulateDay: /* @__PURE__ */ clampDay(julianDaysInMonth),
    epochDayOf: julianEpochDayOf,
    balanceMonth: balanceJulianFamilyMonth,
    monthsBetween: julianFamilyMonthsBetween,
  });
