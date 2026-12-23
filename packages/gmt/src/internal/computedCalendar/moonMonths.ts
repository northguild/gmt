/*
 * What the computed calendars of moon months share: months named for the waxing and waning moon,
 * and at most one leap month, which always takes the same place in its year.
 */
import type { ComputedCalendar } from "./contract";
import { MAX_EPOCH_DAY, epochDayOfDate, isoDateString } from "../epochDay";
import { plainDateOf } from "../inputChecks";
import { ordinalOfMonthCode } from "../lunisolar/fields";
import { lunisolarCalendar } from "../lunisolar/arithmetic";
import {
  type LunisolarYearSource,
  monthsInYearOf,
} from "../lunisolar/yearData";

/** Where a day falls in the moon's month. */
export type MoonPhase = "waxing" | "full" | "waning" | "new";

/**
 * Days 1 to 14 wax, 15 is the full moon, the month's last day is the new moon, the rest wane; and
 * the day within its waxing or waning fortnight, 1 to 15.
 */
export function moonDayOf(
  day: number,
  daysInMonth: number,
): { moonPhase: MoonPhase; fortnightDay: number } {
  return {
    moonPhase:
      day < 15
        ? "waxing"
        : day === 15
          ? "full"
          : day === daysInMonth
            ? "new"
            : "waning",
    fortnightDay: day - 15 * Math.floor(day / 16),
  };
}

/** What a calendar of moon months states about itself. */
export interface MoonMonthsRule {
  /** The year data. It throws `RangeError` for a year the calendar does not read. */
  yearOf: LunisolarYearSource;
  /** The calendar's only leap month code. */
  leapCode: "M03L" | "M07L";
  /** The ordinal of the leap month in a year that has it: 4 for `M03L`, 8 for `M07L`. */
  leapMonth: number;
  /** The first day the calendar reads. */
  firstEpochDay: number;
  /** The fields of a day; it throws `RangeError` outside the calendar's range. */
  fieldsAt: ComputedCalendar["fieldsAt"];
  /** Whole months from the first day of `year0` to the first day of `year1`, exact. */
  monthsFromYear: (year0: number, year1: number) => number;
  /** The mean number of months in a year. */
  meanMonthsInYear: number;
}

/**
 * The ordinal month of `monthCode`. The leap code is the only valid one (Intl era/monthCode
 * §4.1.4 `IsValidMonthCodeForCalendar`), so any other leap code throws whatever the overflow (§4.1.24
 * `NonISOResolveFields` validates before it constrains). The leap month in a year without it
 * constrains forward to the month after its place.
 *
 * @throws RangeError for an invalid code, or a missing leap month with `reject`
 */
function moonMonthsOrdinalOfMonthCode(
  rule: MoonMonthsRule,
  year: number,
  monthCode: string,
  overflow: "constrain" | "reject",
): number {
  const data = rule.yearOf(year);
  if (monthCode.endsWith("L") && monthCode !== rule.leapCode) {
    throw new RangeError("invalid month code");
  }
  if (
    monthCode === rule.leapCode &&
    data.leapMonth === 0 &&
    overflow === "constrain"
  ) {
    return rule.leapMonth;
  }

  return ordinalOfMonthCode(data, monthCode, overflow);
}

/** `(year, month)` with an ordinal month out of the year's range carried into the right year. */
function moonMonthsBalanceMonth(
  rule: MoonMonthsRule,
  year: number,
  month: number,
): { year: number; month: number } {
  let target = year + Math.floor((month - 1) / rule.meanMonthsInYear);
  let inYear = month - rule.monthsFromYear(year, target);
  // Loop bound: the mean-year estimate is at most one year off, so each loop runs at most once.
  while (inYear < 1) {
    target--;
    inYear = month - rule.monthsFromYear(year, target);
  }
  while (inYear > monthsInYearOf(rule.yearOf(target))) {
    target++;
    inYear = month - rule.monthsFromYear(year, target);
  }

  return { year: target, month: inYear };
}

/** The calendar `rule` describes, for the shared add and until algorithms. */
export function moonMonthsCalendar(rule: MoonMonthsRule): ComputedCalendar {
  return {
    ...lunisolarCalendar(rule.yearOf),
    firstEpochDay: rule.firstEpochDay,
    fieldsAt: rule.fieldsAt,
    ordinalOfMonthCode: (year, monthCode, overflow) =>
      moonMonthsOrdinalOfMonthCode(rule, year, monthCode, overflow),
    balanceMonth: (year, month) => moonMonthsBalanceMonth(rule, year, month),
    monthsBetween: (year0, month0, year1, month1) =>
      rule.monthsFromYear(year0, year1) + month1 - month0,
  };
}

/**
 * Read an ISO date string (`plainDateOf`) with `fieldsAt`; `null` for anything `plainDateOf`
 * refuses or a date before `firstEpochDay`.
 */
export function readMoonMonthsDate<F>(
  value: unknown,
  firstEpochDay: number,
  fieldsAt: (epochDay: number) => F,
): F | null {
  const date = plainDateOf(value);
  if (date === null) {
    return null;
  }
  const epochDay = epochDayOfDate(date);

  return epochDay < firstEpochDay ? null : fieldsAt(epochDay);
}

/**
 * The ISO date of a date of `calendar` given by year, month code and day, or `""` when the year or
 * day is not an integer, the month code is not a string, the day does not exist in the month, or
 * the date is outside the calendar's range. It never clamps.
 *
 * @throws RangeError for a year the calendar does not read or a month code the year does not have
 * (an invalid code, `M13`, the leap month in a common year); the public function catches it
 */
export function buildMoonMonthsDate(
  calendar: ComputedCalendar,
  year: unknown,
  monthCode: unknown,
  day: unknown,
): string {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(day) ||
    typeof monthCode !== "string"
  ) {
    return "";
  }
  const month = calendar.ordinalOfMonthCode(
    year as number,
    monthCode,
    "reject",
  );
  const d = day as number;
  if (d < 1 || d > calendar.daysInMonth(year as number, month)) {
    return "";
  }
  const epochDay = calendar.epochDayOf(year as number, month, d);
  if (epochDay < calendar.firstEpochDay || epochDay > MAX_EPOCH_DAY) {
    return "";
  }

  return isoDateString(epochDay);
}
