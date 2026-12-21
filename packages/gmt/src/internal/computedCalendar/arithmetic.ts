import type {
  CalendarDateUnit,
  DateDurationFields,
} from "../temporalCompat/calendarDateArithmetic";
import type { ComputedCalendar } from "./contract";

/** Throws RangeError unless `calendar` can read `epochDay`; `NaN` throws too. */
function assertInRange(calendar: ComputedCalendar, epochDay: number): void {
  if (
    !(epochDay >= calendar.firstEpochDay && epochDay <= calendar.lastEpochDay)
  ) {
    throw new RangeError("date outside the calendar's range");
  }
}

/**
 * `epochDay` plus a date duration in `calendar` (Intl era/monthCode §4.1.18 `NonISODateAdd`): the
 * years first, keeping the month code (a leap month the target year lacks constrains to the common
 * month or throws); then the months by ordinal across years (§4.1.16); then `weeks × 7 + days`. A
 * day clamped to the target month's length throws under `reject`.
 *
 * Cost: O(1) contract calls plus what each member costs.
 *
 * @throws RangeError for a result outside the calendar's range, or a refused overflow
 */
export function computedDateAdd(
  calendar: ComputedCalendar,
  epochDay: number,
  duration: DateDurationFields,
  overflow: "constrain" | "reject",
): number {
  const parts = calendar.fieldsAt(epochDay);
  const year = parts.year + duration.years;
  const month0 = calendar.ordinalOfMonthCode(year, parts.monthCode, overflow);
  const target = calendar.balanceMonth(year, month0 + duration.months);
  const daysInMonth = calendar.daysInMonth(target.year, target.month);
  if (parts.day > daysInMonth && overflow === "reject") {
    throw new RangeError("day out of range");
  }
  const result =
    calendar.epochDayOf(
      target.year,
      target.month,
      Math.min(parts.day, daysInMonth),
    ) +
    7 * duration.weeks +
    duration.days;
  assertInRange(calendar, result);
  return result;
}

/** The sign of `a - b` times `sign`, positive when `a` is past `b` in the direction `sign`. */
function passes(sign: 1 | -1, a: number, b: number): number {
  return sign * (a - b);
}

/**
 * Temporal §3.5.5 `CompareSurpasses` on a (year, month, day) against the target: whether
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

function normalize(value: number): number {
  return value === 0 ? 0 : value;
}

/**
 * The difference from `epochOne` to `epochTwo` in `calendar` (Intl era/monthCode §4.1.19
 * `NonISODateUntil` with §4.1.17 `NonISODateSurpasses`): the whole years, then months, then days
 * (or weeks and days), each the largest count that does not surpass `epochTwo`.
 *
 * The year count is read off the two years and corrected once; the month count is read off
 * `monthsBetween` and corrected once. Cost: O(1) contract calls plus what each member costs.
 *
 * @throws RangeError for a date outside the calendar's range
 */
export function computedDateUntil(
  calendar: ComputedCalendar,
  epochOne: number,
  epochTwo: number,
  largestUnit: CalendarDateUnit,
): DateDurationFields {
  assertInRange(calendar, epochOne);
  assertInRange(calendar, epochTwo);
  if (epochOne === epochTwo) {
    return { years: 0, months: 0, weeks: 0, days: 0 };
  }
  const sign = epochOne < epochTwo ? 1 : -1;
  const from = calendar.fieldsAt(epochOne);
  const to = calendar.fieldsAt(epochTwo);
  const fromKey = calendar.monthCodeKey(from.monthCode);
  const toKey = calendar.monthCodeKey(to.monthCode);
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
          calendar.ordinalOfMonthCode(year, from.monthCode, "constrain"),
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
  let base = { year: from.year, month: from.month };
  if (largestUnit === "year" || largestUnit === "month") {
    const year0 = from.year + years;
    const month0 = calendar.ordinalOfMonthCode(
      year0,
      from.monthCode,
      "constrain",
    );
    const surpassesMonths = (count: number): boolean => {
      const added = calendar.balanceMonth(year0, month0 + count);
      return surpassesLexicographic(sign, added.year, added.month, from.day, {
        year: to.year,
        monthKey: to.month,
        day: to.day,
      });
    };
    months = calendar.monthsBetween(year0, month0, to.year, to.month);
    if (surpassesMonths(months)) {
      months -= sign;
    }
    base = calendar.balanceMonth(year0, month0 + months);
  }

  const baseDay = Math.min(
    from.day,
    calendar.daysInMonth(base.year, base.month),
  );
  const days = epochTwo - calendar.epochDayOf(base.year, base.month, baseDay);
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
