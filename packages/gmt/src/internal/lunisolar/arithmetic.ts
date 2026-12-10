import type {
  CalendarDateUnit,
  DateDurationFields,
} from "../temporalCompat/calendarDateArithmetic";
import { assertMonthsInRange } from "../temporalCompat/monthRange";
import {
  epochDayOfIso,
  type IsoDate,
  isoOfEpochDay,
  lunisolarFieldsOf,
  ordinalOfMonthCode,
  parseMonthCode,
} from "./fields";
import {
  computeDaysInMonth,
  countDaysBeforeMonth,
  type Lunisolar,
  lunisolarYear,
  monthsInYearOf,
} from "./yearData";

interface YearMonth {
  year: number;
  month: number;
}

/**
 * Intl era/monthCode §4.1.16 `BalanceNonISODate`, for the month only: carries an out-of-range
 * ordinal month into the neighbouring years. One year-data read per year carried.
 */
function balanceMonth(
  calendar: Lunisolar,
  year: number,
  month: number,
): YearMonth {
  let resolvedYear = year;
  let resolvedMonth = month;
  while (resolvedMonth <= 0) {
    resolvedYear--;
    resolvedMonth += monthsInYearOf(calendar, resolvedYear);
  }
  let monthsInYear = monthsInYearOf(calendar, resolvedYear);
  while (resolvedMonth > monthsInYear) {
    resolvedMonth -= monthsInYear;
    resolvedYear++;
    monthsInYear = monthsInYearOf(calendar, resolvedYear);
  }
  return { year: resolvedYear, month: resolvedMonth };
}

function daysInMonthOf(calendar: Lunisolar, at: YearMonth): number {
  return computeDaysInMonth(
    lunisolarYear(calendar, at.year).monthLengths,
    at.month,
  );
}

function epochDayOfFields(
  calendar: Lunisolar,
  at: YearMonth,
  day: number,
): number {
  const data = lunisolarYear(calendar, at.year);
  return (
    data.newYearEpochDays +
    countDaysBeforeMonth(data.monthLengths, at.month) +
    day -
    1
  );
}

function assertWholeNumbers(duration: DateDurationFields): void {
  for (const value of [
    duration.years,
    duration.months,
    duration.weeks,
    duration.days,
  ]) {
    if (!Number.isInteger(value)) {
      throw new RangeError("duration fields must be whole numbers");
    }
  }
}

/**
 * `iso` plus a date duration in `calendar` (Intl era/monthCode §4.1.18 `NonISODateAdd`): the years
 * first, keeping the month code (a leap month the target year lacks constrains to the common month
 * or throws); then the months by ordinal across years (§4.1.16); then `weeks × 7 + days`. A day
 * clamped to the target month's length throws under `reject`.
 *
 * Cost: O(|years| + |months| / 12) year-data reads.
 *
 * @throws RangeError for a result outside Temporal's range, or a refused overflow
 */
export function lunisolarDateAdd(
  iso: IsoDate,
  calendar: Lunisolar,
  duration: DateDurationFields,
  overflow: "constrain" | "reject",
): IsoDate {
  assertWholeNumbers(duration);
  assertMonthsInRange(duration.months);
  const parts = lunisolarFieldsOf(iso, calendar);
  const year = parts.year + duration.years;
  const month0 = ordinalOfMonthCode(
    lunisolarYear(calendar, year),
    parts.monthCode,
    overflow,
  );
  const target = balanceMonth(calendar, year, month0 + duration.months);
  const daysInMonth = daysInMonthOf(calendar, target);
  if (parts.day > daysInMonth && overflow === "reject") {
    throw new RangeError("day out of range");
  }
  return isoOfEpochDay(
    epochDayOfFields(calendar, target, Math.min(parts.day, daysInMonth)) +
      7 * duration.weeks +
      duration.days,
  );
}

/** The sign of `a - b` times `sign`, positive when `a` is past `b` in the direction `sign`. */
function passes(sign: 1 | -1, a: number, b: number): number {
  return sign * (a - b);
}

/**
 * Intl era/monthCode §4.1.17 `CompareSurpasses` on a (year, month, day) against the target: whether
 * the first is past the second in the direction of `sign`. A month is an ordinal or a (number,
 * leap) pair; a leap month sorts after the common month of its number.
 */
function surpassesLexicographic(
  sign: 1 | -1,
  year: number,
  monthKey: number,
  day: number,
  target: { year: number; monthKey: number; day: number },
): boolean {
  if (year !== target.year) {
    return passes(sign, year, target.year) > 0;
  }
  if (monthKey !== target.monthKey) {
    return passes(sign, monthKey, target.monthKey) > 0;
  }
  return passes(sign, day, target.day) > 0;
}

function monthCodeKey(monthCode: string): number {
  const { number, isLeap } = parseMonthCode(monthCode);
  return number * 2 + (isLeap ? 1 : 0);
}

/** Months from `(year0, month0)` to `(year1, month1)`, negative when the second is earlier. */
function monthsBetween(
  calendar: Lunisolar,
  year0: number,
  month0: number,
  year1: number,
  month1: number,
): number {
  if (year1 < year0 || (year1 === year0 && month1 < month0)) {
    return -monthsBetween(calendar, year1, month1, year0, month0);
  }
  if (year1 === year0) {
    return month1 - month0;
  }
  // No closed form: each year's month count comes from its own table or mean-motion data.
  let total = monthsInYearOf(calendar, year0) - month0 + month1;
  for (let year = year0 + 1; year < year1; year++) {
    total += monthsInYearOf(calendar, year);
  }
  return total;
}

function normalize(value: number): number {
  return value === 0 ? 0 : value;
}

/**
 * The difference from `one` to `two` in `calendar` (Intl era/monthCode §4.1.19 `NonISODateUntil`
 * with §4.1.17 `NonISODateSurpasses`): the whole years, then months, then days (or weeks and days),
 * each the largest count that does not surpass `two`.
 *
 * The year count is read off the two years and corrected once; the month count is read off the
 * ordinal distance and corrected once. Cost: O(years between) year-data reads for `month`, O(1) for
 * `year`, `week` and `day`.
 *
 * @throws RangeError for a date outside Temporal's range
 */
export function lunisolarDateUntil(
  one: IsoDate,
  two: IsoDate,
  calendar: Lunisolar,
  largestUnit: CalendarDateUnit,
): DateDurationFields {
  const epochOne = epochDayOfIso(one);
  const epochTwo = epochDayOfIso(two);
  if (epochOne === epochTwo) {
    return { years: 0, months: 0, weeks: 0, days: 0 };
  }
  const sign = epochOne < epochTwo ? 1 : -1;
  const from = lunisolarFieldsOf(one, calendar);
  const to = lunisolarFieldsOf(two, calendar);
  const fromKey = monthCodeKey(from.monthCode);
  const toKey = monthCodeKey(to.monthCode);
  const target = { year: to.year, monthKey: toKey, day: to.day };

  let years = 0;
  if (largestUnit === "year") {
    // §4.1.17 step 4 compares month codes; step 7 compares the month the candidate year really has
    // (a leap month the year lacks constrains to its common month) and the unclamped day.
    const surpassesYears = (count: number): boolean => {
      const year = from.year + count;
      return (
        surpassesLexicographic(sign, year, fromKey, from.day, target) ||
        surpassesLexicographic(
          sign,
          year,
          ordinalOfMonthCode(
            lunisolarYear(calendar, year),
            from.monthCode,
            "constrain",
          ),
          from.day,
          { year: to.year, monthKey: to.month, day: to.day },
        )
      );
    };
    years = to.year - from.year;
    if (surpassesYears(years)) {
      years -= sign;
    }
  }

  let months = 0;
  let base: YearMonth = { year: from.year, month: from.month };
  if (largestUnit === "year" || largestUnit === "month") {
    const year0 = from.year + years;
    const month0 = ordinalOfMonthCode(
      lunisolarYear(calendar, year0),
      from.monthCode,
      "constrain",
    );
    const surpassesMonths = (count: number): boolean => {
      const added = balanceMonth(calendar, year0, month0 + count);
      return surpassesLexicographic(sign, added.year, added.month, from.day, {
        year: to.year,
        monthKey: to.month,
        day: to.day,
      });
    };
    months = monthsBetween(calendar, year0, month0, to.year, to.month);
    if (surpassesMonths(months)) {
      months -= sign;
    }
    base = balanceMonth(calendar, year0, month0 + months);
  }

  const baseDay = Math.min(from.day, daysInMonthOf(calendar, base));
  const days = epochTwo - epochDayOfFields(calendar, base, baseDay);
  if (largestUnit === "week") {
    const weeks = Math.trunc(days / 7);
    return {
      years: 0,
      months: 0,
      weeks: normalize(weeks),
      days: normalize(days - 7 * weeks),
    };
  }
  return {
    years: normalize(years),
    months: normalize(months),
    weeks: 0,
    days: normalize(days),
  };
}
