/*
 * The Vietnamese lunar calendar as GMT uses it: months start on the civil day of the new moon,
 * counted at UTC+7 from 1968-01-01 (and at China's offset before), so its dates differ from
 * `chinese` on some days. A year has 12 or 13 months of 29 or 30 days; a leap month carries an `L`
 * in its code (`M02L`) and follows the month whose number it repeats. `year` is the related ISO
 * year (the ISO year in which the lunar year begins), and there is no era.
 *
 * Every rule comes from the lunisolar engine (`internal/lunisolar`), fed by the year source in
 * `vietnamYears.ts`: a generated table for 1967-2102, China's years before it, and mean motion at
 * UTC+7 after it. Before 1968 the year, month and day are those of the Chinese calendar;
 * calendars printed at the time can differ. Lunar 1967 ends with a 29-day month, so it has 354 days
 * against China's 355. UTC+7 is the count of Northern Vietnam from 1968 and of all of Vietnam from
 * 1976. Southern Vietnam counted at UTC+8 until then, so four of its months between 1968 and 1975
 * start a day later; `chinese` has those dates.
 *
 * GMT computes this calendar itself because neither Temporal nor CLDR has an id for it (an
 * owner-approved exception to the rule that GMT does not compute dates CLDR names, as for
 * Armenian). A CLDR id that every engine accepts would retire it; the calendar-id canary watches.
 */
import type { ComputedCalendar } from "./contract";
import {
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
  epochDayOfDate,
  isoDateString,
} from "../epochDay";
import { plainDateOf } from "../inputChecks";
import {
  fieldsInYears,
  isoOfEpochDay,
  ordinalOfMonthCode,
} from "../lunisolar/fields";
import type { LunisolarFields } from "../lunisolar/fields";
import { lunisolarCalendar } from "../lunisolar/arithmetic";
import { vietnameseYear } from "../lunisolar/vietnamYears";
import {
  computeDaysInMonth,
  countDaysBeforeMonth,
} from "../lunisolar/yearData";

/** Every field of a Vietnamese date. */
export interface VietnameseFields extends LunisolarFields {
  /** Day of the year, from 1. */
  dayOfYear: number;
}

/**
 * Every Vietnamese field of the date `epochDay` names.
 * @throws RangeError outside `MIN_EPOCH_DAY` to `MAX_EPOCH_DAY` (TC39 `ISODateWithinLimits`)
 */
export function vietnameseFieldsAt(epochDay: number): VietnameseFields {
  const fields = fieldsInYears(
    epochDay,
    isoOfEpochDay(epochDay).year,
    vietnameseYear,
  );
  return {
    year: fields.year,
    month: fields.month,
    monthCode: fields.monthCode,
    day: fields.day,
    dayOfYear: epochDay - vietnameseYear(fields.year).newYearEpochDays + 1,
    daysInMonth: fields.daysInMonth,
    daysInYear: fields.daysInYear,
    monthsInYear: fields.monthsInYear,
    inLeapYear: fields.inLeapYear,
  };
}

/** The Vietnamese calendar for the shared add and until algorithms. */
export const VIETNAMESE_CALENDAR: ComputedCalendar =
  /* @__PURE__ */ lunisolarCalendar(vietnameseYear);

/**
 * Read an ISO date string (`plainDateOf`) as a Vietnamese date; `null` for anything `plainDateOf`
 * refuses or a date outside Temporal's range.
 */
export function readVietnameseDate(value: unknown): VietnameseFields | null {
  const date = plainDateOf(value);

  return date === null ? null : vietnameseFieldsAt(epochDayOfDate(date));
}

/**
 * The ISO date of a Vietnamese date given by year, month code and day, or `""` when the year or
 * day is not an integer, the month code is not a string, the day does not exist in the month, or
 * the date is outside Temporal's range. It never clamps.
 *
 * @throws RangeError for a year outside the engine's range or a month code the year does not have
 * (an invalid code, `M13`, a leap month the year lacks); the public function catches it
 */
export function buildVietnameseDateFromYear(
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
  const data = vietnameseYear(year as number);
  const month = ordinalOfMonthCode(data, monthCode, "reject");
  const d = day as number;
  if (d < 1 || d > computeDaysInMonth(data.monthLengths, month)) {
    return "";
  }
  const epochDay =
    data.newYearEpochDays +
    countDaysBeforeMonth(data.monthLengths, month) +
    d -
    1;
  if (epochDay < MIN_EPOCH_DAY || epochDay > MAX_EPOCH_DAY) {
    return "";
  }

  return isoDateString(epochDay);
}
