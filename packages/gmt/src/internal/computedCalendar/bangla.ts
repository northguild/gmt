/*
 * The Bangla calendar of Bangladesh: twelve months from 1 Boishakh, in mid-April, to the end of
 * Choitro. Papers there have followed three rules, each named here by the first year of its
 * official use:
 *
 * | Rule   | Months of 31 days | Falgun     | Choitro    | Leap year                      |
 * | ------ | ----------------- | ---------- | ---------- | ------------------------------ |
 * | "1988" | the first five    | 30         | 30, leap 31 | the Bangla year divides by 4  |
 * | "1994" | the first five    | 30, leap 31 | 30        | Gregorian year `year + 594`    |
 * | "2019" | the first six     | 29, leap 30 | 30        | Gregorian year `year + 594`    |
 *
 * No rule is named "1987", the year usually given for the reform: writers use it for both the
 * `"1988"` and the `"1994"` rule, which put the leap day in different months.
 *
 * Every other month has 30 days. Under `"1994"` and `"2019"`, 1 Boishakh is 14 April of the
 * Gregorian year `year + 593`, and `year + 594` is the year that holds the end of Falgun. Under
 * `"1988"` the year starts by day count from 1 Boishakh 1395 = 1988-04-14, so it moves against
 * April. Years outside those a rule dated are computed by the same rule, and year 0 and negative
 * years run back from 1. One Bangla day is one ISO civil day, so the core maps epoch days
 * (`internal/epochDay.ts`) both ways with closed formulas: no table, no loop and no astronomy.
 *
 * Sources: Banglapedia, "Bangabda" (Asiatic Society of Bangladesh), and TBS News
 * (https://www.tbsnews.net/node/403202: the leap year divides by 4) for `"1988"`; Prothom Alo
 * (https://www.prothomalo.com/bangladesh/article/1146656: the leap day in Falgun) for `"1994"`; the
 * 2019 reports of bdnews24, Dhaka Tribune and The Financial Express for `"2019"`; and dates printed
 * in the Bangladesh Gazette, listed in the oracle tests, for all three. Numbers compared, no code
 * copied.
 *
 * GMT computes this calendar itself because no CLDR id exists for it (an owner-approved exception
 * to the rule that GMT does not compute dates CLDR names). A CLDR type that every engine accepts
 * would retire it; the calendar-id canary watches for that.
 */
import { clampDay } from "./clampDay";
import type {
  BanglaCalendarDate,
  BanglaCalendarRule,
} from "../../types/bangla-calendar-date";
import {
  epochDayOf,
  epochDayOfDate,
  isoDateString,
  isoFieldsOf,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../epochDay";
import { plainDateOf } from "../inputChecks";
import type { ComputedCalendar } from "./contract";
import { balanceFixedMonth, fixedMonthsBetween } from "./fixedMonths";
import { monthCodeKey, readMonthCode } from "./monthCode";

const floor = Math.floor;
const MONTHS_IN_YEAR = 12;
/** Epoch day of 1 Boishakh of year 1 by the `"1988"` day count. */
const EPOCH_DAY_1988_RULE = -502_480;
/** The Gregorian year in which Bangla year `y` begins is `y + 593`. */
const GREGORIAN_OFFSET = 593;

/** What tells one rule from another. */
interface BanglaRuleData {
  /** Leading months of 31 days. */
  longMonths: 5 | 6;
  /** Days of month 11, Falgun, in a common year. */
  falgunDays: 29 | 30;
  /** The month that takes the extra day of a leap year. */
  leapMonth: 11 | 12;
  /** Epoch day of 1 Boishakh of `year`. */
  yearStart(year: number): number;
  /** The year that holds `epochDay`. */
  yearOf(epochDay: number): number;
}

/** 1 Boishakh fixed on 14 April. */
const APRIL_14_YEARS: Pick<BanglaRuleData, "yearStart" | "yearOf"> = {
  yearStart: (year) => epochDayOf(year + GREGORIAN_OFFSET, 4, 14),
  yearOf(epochDay) {
    const [year, month, day] = isoFieldsOf(epochDay);
    const begun = month > 4 || (month === 4 && day >= 14);

    return year - GREGORIAN_OFFSET - (begun ? 0 : 1);
  },
};

/** 365 days a year, and 366 when the year divides by 4. */
const COUNTED_YEARS: Pick<BanglaRuleData, "yearStart" | "yearOf"> = {
  yearStart: (year) =>
    EPOCH_DAY_1988_RULE + 365 * (year - 1) + floor((year - 1) / 4),
  yearOf: (epochDay) =>
    floor((4 * (epochDay - EPOCH_DAY_1988_RULE) + 3) / 1461) + 1,
};

/** A `ComputedCalendar` with every field of a Bangla date. */
export type BanglaCalendar = ComputedCalendar & {
  /** @throws RangeError outside `MIN_EPOCH_DAY` to `MAX_EPOCH_DAY` */
  fullFieldsAt(epochDay: number): BanglaCalendarDate;
};

/** The calendar of one rule; every member is O(1). */
function banglaCalendar(data: BanglaRuleData): BanglaCalendar {
  const { longMonths, falgunDays, leapMonth, yearStart, yearOf } = data;

  const isLeap = (year: number): boolean =>
    yearStart(year + 1) - yearStart(year) === 366;

  const daysInMonth = (year: number, month: number): number => {
    if (month <= longMonths) {
      return 31;
    }
    const extra = month === leapMonth && isLeap(year) ? 1 : 0;

    return (month === 11 ? falgunDays : 30) + extra;
  };

  const daysBeforeMonth = (year: number, month: number): number => {
    const days = 30 * (month - 1) + Math.min(month - 1, longMonths);

    return month === MONTHS_IN_YEAR ? days + daysInMonth(year, 11) - 30 : days;
  };

  const fullFieldsAt = (epochDay: number): BanglaCalendarDate => {
    if (!(epochDay >= MIN_EPOCH_DAY && epochDay <= MAX_EPOCH_DAY)) {
      throw new RangeError(`Outside Temporal's range: ${epochDay}`);
    }
    const year = yearOf(epochDay);
    const r = epochDay - yearStart(year);
    let month: number;
    if (r >= daysBeforeMonth(year, MONTHS_IN_YEAR)) {
      month = MONTHS_IN_YEAR;
    } else if (r < 31 * longMonths) {
      month = floor(r / 31) + 1;
    } else {
      month = Math.min(11, floor((r - longMonths) / 30) + 1);
    }
    const inLeapYear = isLeap(year);

    return {
      year,
      month,
      monthCode: `M${String(month).padStart(2, "0")}`,
      day: r - daysBeforeMonth(year, month) + 1,
      dayOfYear: r + 1,
      daysInMonth: daysInMonth(year, month),
      daysInYear: inLeapYear ? 366 : 365,
      inLeapYear,
    };
  };

  return Object.freeze({
    firstEpochDay: MIN_EPOCH_DAY,
    lastEpochDay: MAX_EPOCH_DAY,
    fullFieldsAt,
    fieldsAt(epochDay: number) {
      const { year, month, monthCode, day } = fullFieldsAt(epochDay);

      return { year, month, monthCode, day };
    },
    // Every year has `M01` to `M12`, so `overflow` never changes the answer.
    ordinalOfMonthCode(_year: number, monthCode: string) {
      const month = ordinalOfBanglaMonthCode(monthCode);
      if (month === null) {
        throw new RangeError(`Invalid Bangla month code: ${monthCode}`);
      }

      return month;
    },
    monthCodeKey,
    daysInMonth,
    regulateDay: clampDay(daysInMonth),
    epochDayOf: (year: number, month: number, day: number) =>
      yearStart(year) + daysBeforeMonth(year, month) + day - 1,
    // fallow-ignore-next-line code-duplication -- the same two bindings as armenian.ts and bahai.ts; only the month count differs
    balanceMonth: (year: number, month: number) =>
      balanceFixedMonth(MONTHS_IN_YEAR, year, month),
    monthsBetween: (
      year0: number,
      month0: number,
      year1: number,
      month1: number,
    ) => fixedMonthsBetween(MONTHS_IN_YEAR, year0, month0, year1, month1),
  });
}

/** Month code to ordinal, or `null` for anything but `M01` to `M12`. */
function ordinalOfBanglaMonthCode(monthCode: unknown): number | null {
  const parts = readMonthCode(monthCode);

  return parts === null || parts.isLeap || parts.number > MONTHS_IN_YEAR
    ? null
    : parts.number;
}

/** The three calendars, in an object with no prototype. */
function banglaRules(): Readonly<Record<BanglaCalendarRule, BanglaCalendar>> {
  const rules: Record<BanglaCalendarRule, BanglaCalendar> = {
    "1988": banglaCalendar({
      longMonths: 5,
      falgunDays: 30,
      leapMonth: 12,
      ...COUNTED_YEARS,
    }),
    "1994": banglaCalendar({
      longMonths: 5,
      falgunDays: 30,
      leapMonth: 11,
      ...APRIL_14_YEARS,
    }),
    "2019": banglaCalendar({
      longMonths: 6,
      falgunDays: 29,
      leapMonth: 11,
      ...APRIL_14_YEARS,
    }),
  };

  return Object.freeze(Object.assign(Object.create(null), rules));
}

/** The calendar of each rule. */
export const BANGLA_RULES = /* @__PURE__ */ banglaRules();

/** The calendar under `rule`, or `null` unless `rule` is a primitive string naming one. */
export function banglaCalendarOf(rule: unknown): BanglaCalendar | null {
  return typeof rule === "string" && Object.hasOwn(BANGLA_RULES, rule)
    ? BANGLA_RULES[rule as BanglaCalendarRule]
    : null;
}

/**
 * Read an ISO date string (`plainDateOf`) as a Bangla date under `rule`; `null` for anything
 * `plainDateOf` refuses, an unknown `rule` or a date outside Temporal's range.
 */
export function readBanglaDate(
  value: unknown,
  rule: unknown,
): BanglaCalendarDate | null {
  const calendar = banglaCalendarOf(rule);
  const date = plainDateOf(value);

  return calendar === null || date === null
    ? null
    : calendar.fullFieldsAt(epochDayOfDate(date));
}

/**
 * The ISO date of a Bangla date given by year, month code and day under `rule`, or `""` when
 * `rule` names none, the year or day is not an integer, the month code is not `M01` to `M12`, the
 * day does not exist, or the date is outside Temporal's range.
 */
export function buildBanglaDateFromYear(
  year: unknown,
  monthCode: unknown,
  day: unknown,
  rule: unknown,
): string {
  const calendar = banglaCalendarOf(rule);
  const month = ordinalOfBanglaMonthCode(monthCode);
  if (
    calendar === null ||
    month === null ||
    !Number.isInteger(year) ||
    !Number.isInteger(day)
  ) {
    return "";
  }
  const y = year as number;
  const d = day as number;
  if (d < 1 || d > calendar.daysInMonth(y, month)) {
    return "";
  }
  const epochDay = calendar.epochDayOf(y, month, d);
  if (epochDay < MIN_EPOCH_DAY || epochDay > MAX_EPOCH_DAY) {
    return "";
  }

  return isoDateString(epochDay);
}
