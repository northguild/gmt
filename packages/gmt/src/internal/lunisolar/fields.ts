import {
  epochDayOf,
  isoFieldsOf,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../epochDay";
import { readMonthCode } from "../computedCalendar";
import {
  computeDaysInMonth,
  countDaysBeforeMonth,
  chineseYear,
  dangiYear,
  type Lunisolar,
  lunisolarYear,
  type LunisolarYear,
  type LunisolarYearSource,
} from "./yearData";

/** An ISO calendar date. */
export interface IsoDate {
  year: number;
  month: number;
  day: number;
}

/** The fields of a date in `chinese` or `dangi`. */
export interface LunisolarFields {
  /** The related ISO year; no era (Intl era/monthCode §1.1 Table 1). */
  year: number;
  /** The ordinal month, 1 to 13. */
  month: number;
  /** `M` and the two-digit month number, then `L` for a leap month. */
  monthCode: string;
  day: number;
  daysInMonth: number;
  daysInYear: number;
  monthsInYear: number;
  inLeapYear: boolean;
}

/** The fields `lunisolarDateFromFields` builds a date from. */
export interface LunisolarDateFields {
  year: number;
  monthCode?: string;
  month?: number;
  day: number;
}

/** A month code split into its number and leap marker. */
export interface ParsedMonthCode {
  number: number;
  isLeap: boolean;
}

/** Epoch day of an ISO date; RangeError when it is not a real date inside Temporal's range. */
export function epochDayOfIso(iso: IsoDate): number {
  const epoch = epochDayOf(iso.year, iso.month, iso.day);
  if (epoch < MIN_EPOCH_DAY || epoch > MAX_EPOCH_DAY) {
    throw new RangeError("date outside Temporal's range");
  }
  const [year, month, day] = isoFieldsOf(epoch);
  if (year !== iso.year || month !== iso.month || day !== iso.day) {
    throw new RangeError("not an ISO date");
  }
  return epoch;
}

/** The ISO date `epoch` days from 1970-01-01; RangeError outside Temporal's range. */
export function isoOfEpochDay(epoch: number): IsoDate {
  if (!(epoch >= MIN_EPOCH_DAY && epoch <= MAX_EPOCH_DAY)) {
    throw new RangeError("date outside Temporal's range");
  }
  const [year, month, day] = isoFieldsOf(epoch);
  return { year, month, day };
}

/** The ordinal month's month code in a year with the given leap month ordinal. */
export function monthCodeOfOrdinal(month: number, leapMonth: number): string {
  // The leap month takes the number of the month before it; every month after it, its ordinal - 1.
  const number = leapMonth !== 0 && month >= leapMonth ? month - 1 : month;
  return `M${String(number).padStart(2, "0")}${month === leapMonth ? "L" : ""}`;
}

/**
 * Splits `M01`-`M12` and `M01L`-`M12L` (Intl era/monthCode §4.1.4 `IsValidMonthCodeForCalendar`).
 *
 * @throws RangeError for any other text
 */
export function parseMonthCode(monthCode: string): ParsedMonthCode {
  const parts = readMonthCode(monthCode);
  if (parts === null || parts.number < 1 || parts.number > 12) {
    throw new RangeError("invalid month code");
  }
  return parts;
}

/**
 * The ordinal month of `monthCode` in a year (Intl era/monthCode §4.1.7 `MonthCodeToOrdinal`
 * after §4.1.6 `ConstrainMonthCode`): a leap month the year lacks becomes the common month of that
 * number with `constrain` ("skip-backward", Table 3) and throws with `reject`.
 *
 * @throws RangeError for an invalid code, or a missing leap month with `reject`
 */
export function ordinalOfMonthCode(
  data: LunisolarYear,
  monthCode: string,
  overflow: "constrain" | "reject",
): number {
  const { number, isLeap } = parseMonthCode(monthCode);
  const { leapMonth } = data;
  if (isLeap) {
    if (leapMonth === number + 1) {
      return leapMonth;
    }
    if (overflow === "reject") {
      throw new RangeError("leap month not in year");
    }
  }
  return leapMonth !== 0 && number >= leapMonth ? number + 1 : number;
}

/**
 * The fields of an ISO date in the calendar whose years `yearOf` gives. The year is `isoYear`, or an
 * earlier one when the date falls before that year's first day. Callers pass the ISO year of
 * `epoch`, so `chinese`, `dangi` and the Vietnamese calendar step back at most once.
 *
 * @throws RangeError for a year `yearOf` refuses
 */
export function fieldsInYears(
  epoch: number,
  isoYear: number,
  yearOf: LunisolarYearSource,
): LunisolarFields {
  let year = isoYear;
  // Loop bound: every in-range caller passes a year at most one past the date's, so this steps back at most once; the loop only guards a guess further off.
  while (epoch < yearOf(year).newYearEpochDays) {
    year--;
  }
  const { newYearEpochDays, monthLengths, leapMonth } = yearOf(year);
  let day = epoch - newYearEpochDays + 1;
  let month = 1;
  let daysInMonth = computeDaysInMonth(monthLengths, month);
  while (day > daysInMonth) {
    day -= daysInMonth;
    month++;
    daysInMonth = computeDaysInMonth(monthLengths, month);
  }
  const monthsInYear = leapMonth === 0 ? 12 : 13;
  return {
    year,
    month,
    monthCode: monthCodeOfOrdinal(month, leapMonth),
    day,
    daysInMonth,
    daysInYear: countDaysBeforeMonth(monthLengths, monthsInYear + 1),
    monthsInYear,
    inLeapYear: leapMonth !== 0,
  };
}

/**
 * The fields of an ISO date in `calendar` (Intl era/monthCode §4.1.20 in reverse). The year is the
 * ISO year, or the year before it when the date falls before that ISO year's New Year.
 *
 * @throws RangeError for a date outside Temporal's range
 */
export function lunisolarFieldsOf(
  iso: IsoDate,
  calendar: Lunisolar,
): LunisolarFields {
  return fieldsInYears(
    epochDayOfIso(iso),
    iso.year,
    calendar === "chinese" ? chineseYear : dangiYear,
  );
}

/**
 * The ISO date of calendar fields (Intl era/monthCode §4.1.20 `NonISOCalendarDateToISO`). A month
 * code or an ordinal month resolves first, then the day: `constrain` clamps a month past the year's
 * last and a day past the month's last, `reject` throws. Given both, they must agree.
 *
 * @throws RangeError for an invalid month code, a month or day that `reject` refuses, a day below
 * 1, disagreeing month and month code, or a date outside Temporal's range
 */
export function lunisolarDateFromFields(
  calendar: Lunisolar,
  fields: LunisolarDateFields,
  overflow: "constrain" | "reject",
): IsoDate {
  const data = lunisolarYear(calendar, fields.year);
  const monthsInYear = data.leapMonth === 0 ? 12 : 13;
  let month: number;
  if (fields.monthCode === undefined) {
    if (fields.month === undefined) {
      throw new RangeError("month or monthCode required");
    }
    month = fields.month;
  } else {
    month = ordinalOfMonthCode(data, fields.monthCode, overflow);
    if (fields.month !== undefined && fields.month !== month) {
      throw new RangeError("month and monthCode disagree");
    }
  }
  if (!Number.isInteger(month) || month < 1) {
    throw new RangeError("month out of range");
  }
  if (month > monthsInYear) {
    if (overflow === "reject") {
      throw new RangeError("month out of range");
    }
    month = monthsInYear;
  }
  if (!Number.isInteger(fields.day) || fields.day < 1) {
    throw new RangeError("day out of range");
  }
  const daysInMonth = computeDaysInMonth(data.monthLengths, month);
  let day = fields.day;
  if (day > daysInMonth) {
    if (overflow === "reject") {
      throw new RangeError("day out of range");
    }
    day = daysInMonth;
  }
  return isoOfEpochDay(
    data.newYearEpochDays +
      countDaysBeforeMonth(data.monthLengths, month) +
      day -
      1,
  );
}
