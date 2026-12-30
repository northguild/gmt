/*
 * Nepal Sambat: the tithi months of `tithiMonths.ts` over the table of `nepalSambatMonths.ts`, and
 * the fields of one day.
 *
 * The range, 2025-04-14 to 2028-10-18, is shorter than the table at its start: the table holds the
 * whole month of 2025-04-14. It does not hold the first five months of NS 1145, and it ends before
 * the month that could either close NS 1148 or open NS 1149.
 */
import type { NepalSambatCalendarDate } from "../../types/nepal-sambat-calendar-date";
import { epochDayOf } from "../epochDay";
import { nepalSambatMonths } from "../lunisolar/nepalSambatMonths";
import {
  joinTithi,
  splitTithi,
  type TithiMonthsCalendar,
  tithiMonthsCalendar,
} from "./tithiMonths";

/** The grid of Nepal Sambat. Every member is O(1). */
export const NEPAL_SAMBAT_CALENDAR: TithiMonthsCalendar =
  /* @__PURE__ */ tithiMonthsCalendar({
    firstEpochDay: /* @__PURE__ */ epochDayOf(2025, 4, 14),
    lastEpochDay: /* @__PURE__ */ epochDayOf(2028, 10, 18),
    months: nepalSambatMonths,
  });

/**
 * NS 1145 began before the table, on 2024-11-02: the new-year day the Government of Nepal's public
 * holiday notice for 2081 BS gives. It ended on 2025-10-21, which the table of the Nepal Panchanga
 * Nirnayak Vikas Samiti gives: 354 days and 12 months.
 */
const FIRST_YEAR = 1145;
const FIRST_YEAR_START = /* @__PURE__ */ epochDayOf(2024, 11, 2);
const FIRST_YEAR_MONTHS = 12;
/** The table starts with month 6 of NS 1145. */
const FIRST_YEAR_MONTHS_BEFORE_TABLE = 5;
/** The last year of the table, whose end is not known. */
const LAST_YEAR = 1148;

type YearFields = Pick<
  NepalSambatCalendarDate,
  | "month"
  | "dayOfYear"
  | "daysInMonth"
  | "daysInYear"
  | "monthsInYear"
  | "inLeapYear"
>;

/** The month and year fields of `epochDay`, a day of the NS year `year` in table month `index`. */
function yearFields(epochDay: number, year: number, index: number): YearFields {
  const { years, yearStarts, monthStarts } = nepalSambatMonths();
  const place = year - (years[0] as number);
  const start = yearStarts[place] as number;
  const end = yearStarts[place + 1] as number;
  const first =
    year === FIRST_YEAR ? FIRST_YEAR_START : (monthStarts[start] as number);
  const counts = {
    month:
      index -
      start +
      (year === FIRST_YEAR ? FIRST_YEAR_MONTHS_BEFORE_TABLE : 0) +
      1,
    dayOfYear: epochDay - first + 1,
    daysInMonth:
      (monthStarts[index + 1] as number) - (monthStarts[index] as number),
  };
  if (year === LAST_YEAR) {
    return {
      ...counts,
      daysInYear: null,
      monthsInYear: null,
      inLeapYear: null,
    };
  }
  const months = year === FIRST_YEAR ? FIRST_YEAR_MONTHS : end - start;

  return {
    ...counts,
    daysInYear: (monthStarts[end] as number) - first,
    monthsInYear: months,
    inLeapYear: months === 13,
  };
}

/**
 * Every field of the date `epochDay` names.
 *
 * @throws RangeError outside 2025-04-14 to 2028-10-18
 */
export function nepalSambatFieldsAt(epochDay: number): NepalSambatCalendarDate {
  const { monthIndex, year, monthCode, tithi, repeatedDay } =
    NEPAL_SAMBAT_CALENDAR.dayAt(epochDay);
  const { dark, day } = splitTithi(tithi);
  const { month, ...rest } = yearFields(epochDay, year, monthIndex);

  return {
    year,
    month,
    monthCode,
    fortnight: dark ? "ga" : "thva",
    day,
    repeatedDay,
    ...rest,
  };
}

/**
 * The epoch day of one date. `day` is 1 to 15; `second` asks for the second of two days with one
 * lunar day. Nothing is clamped.
 *
 * @throws RangeError when the calendar has no such day in its range
 */
export function nepalSambatEpochDayOf(
  year: number,
  monthCode: string,
  fortnight: NepalSambatCalendarDate["fortnight"],
  day: number,
  second: boolean,
): number {
  return NEPAL_SAMBAT_CALENDAR.epochDayOfTithi(
    year,
    monthCode,
    joinTithi(fortnight === "ga", day),
    second,
  );
}
