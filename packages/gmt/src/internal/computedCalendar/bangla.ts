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
import type {
  BanglaCalendarDate,
  BanglaCalendarRule,
} from "../../types/bangla-calendar-date";
import {
  fixedStartYears,
  longMonthCalendar,
  type LongMonthRule,
} from "./longMonthYears";
import {
  buildSolarDate,
  readSolarDate,
  type SolarMonthsCalendar,
} from "./solarMonths";

const floor = Math.floor;
/** Epoch day of 1 Boishakh of year 1 by the `"1988"` day count. */
const EPOCH_DAY_1988_RULE = -502_480;
/** 1 Boishakh fixed on 14 April; Bangla year `y` begins in the Gregorian year `y + 593`. */
const APRIL_14_YEARS = /* @__PURE__ */ fixedStartYears(593, 4, 14);

/** 365 days a year, and 366 when the year divides by 4. */
const COUNTED_YEARS: Pick<LongMonthRule, "yearStart" | "yearOf"> = {
  yearStart: (year) =>
    EPOCH_DAY_1988_RULE + 365 * (year - 1) + floor((year - 1) / 4),
  yearOf: (epochDay) =>
    floor((4 * (epochDay - EPOCH_DAY_1988_RULE) + 3) / 1461) + 1,
};

/** A `ComputedCalendar` with every field of a Bangla date. */
export type BanglaCalendar = SolarMonthsCalendar;

/** The three calendars, in an object with no prototype. */
function banglaRules(): Readonly<Record<BanglaCalendarRule, BanglaCalendar>> {
  const rules: Record<BanglaCalendarRule, BanglaCalendar> = {
    "1988": longMonthCalendar({
      longMonths: 5,
      month11Days: 30,
      leapMonth: 12,
      ...COUNTED_YEARS,
    }),
    "1994": longMonthCalendar({
      longMonths: 5,
      month11Days: 30,
      leapMonth: 11,
      ...APRIL_14_YEARS,
    }),
    "2019": longMonthCalendar({
      longMonths: 6,
      month11Days: 29,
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
  return readSolarDate(banglaCalendarOf(rule), value);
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
  return buildSolarDate(banglaCalendarOf(rule), year, monthCode, day);
}
