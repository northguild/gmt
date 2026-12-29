/*
 * The Islamic calendar with each month started by a crescent criterion that the caller states: 12
 * lunar months of 29 or 30 days, 1 Muharram 1438 to the end of 1631 AH. There is no leap month.
 *
 * An Islamic day runs from sunset to sunset. It is read as the ISO date that holds its daylight
 * part, as the published tables of Malaysia and Türkiye do.
 *
 * Temporal's Islamic calendars are other calendars: the months of `islamic-umalqura` are calculated
 * by King Abdulaziz City for Science and Technology, and `islamic-civil` and `islamic-tbla` count
 * by a fixed 30-year cycle.
 */
import type { IslamicCrescentCalendarDate } from "../../../types/islamic-crescent-calendar";
import { EPOCH_JD } from "../../astronomy/deltaT";
import { DAYS_PER_LUNATION, MEAN_NEW_MOON_JD } from "../../astronomy/newMoon";
import { epochDayOfDate, isoDateString } from "../../epochDay";
import { plainDateOf } from "../../inputChecks";
import { isOptionsArgument } from "../../isObject";
import { clampDay } from "../clampDay";
import type { ComputedCalendar } from "../contract";
import { balanceFixedMonth, fixedMonthsBetween } from "../fixedMonths";
import { monthCodeKey, readMonthCode } from "../monthCode";
import { readCrescentCriterion } from "./criterion";
import {
  crescentMonthStarts,
  END_LUNATION,
  FIRST_LUNATION,
  FIRST_YEAR,
  LAST_YEAR,
  lunationOf,
  monthOfLunation,
} from "./monthStarts";

const MONTHS_IN_YEAR = 12;

/** A calendar that also gives every field of a date. */
export type IslamicCrescentCalendar = ComputedCalendar & {
  /** Whether a day is in the range. Reads the two ends of it only for a day near one of them. */
  contains(epochDay: number): boolean;
  fullFieldsAt(epochDay: number): IslamicCrescentCalendarDate;
};

/** The month a month code names, or `null` for any code but `M01` to `M12`. */
function monthOf(monthCode: unknown): number | null {
  const parts = readMonthCode(monthCode);

  return parts === null || parts.isLeap || parts.number > MONTHS_IN_YEAR
    ? null
    : parts.number;
}

/** Whether `year` is a whole number in the range GMT reads. */
function isYear(year: unknown): year is number {
  return (
    Number.isInteger(year) &&
    (year as number) >= FIRST_YEAR &&
    (year as number) <= LAST_YEAR
  );
}

/**
 * The calendar of one criterion and the caller's supplied starts, both read here once, for the
 * shared add and until algorithms.
 *
 * Cost: `monthStart` for each month a member touches, kept per criterion. `firstEpochDay` and
 * `lastEpochDay` are computed when they are read. The supplied starts are read and checked on each
 * call.
 *
 * @param criterion the caller's criterion, not yet checked
 * @param options the caller's options; only `monthStarts` is read here
 * @returns the calendar
 * @throws when `criterion` or `options` is not valid, or a supplied start does not fit
 */
export function islamicCrescentCalendar(
  criterion: unknown,
  options: unknown,
): IslamicCrescentCalendar {
  const read = readCrescentCriterion(criterion);
  if (read === null || !isOptionsArgument(options)) {
    throw new RangeError("Invalid crescent criterion or options");
  }
  const startOf = crescentMonthStarts(
    read,
    (options as { monthStarts?: unknown } | undefined)?.monthStarts,
  );
  /** The lunation of a month, for a year in the range only. */
  const checkedLunation = (year: number, month: number): number => {
    if (!isYear(year)) {
      throw new RangeError(`Outside the calendar's range: ${year}`);
    }

    return lunationOf(year, month);
  };

  /**
   * The lunation whose month holds a day, or `null` outside the range.
   *
   * A true conjunction is within a day of the mean one, and a month starts after its conjunction and
   * no later than the first evening that follows the next one. So the month of a day is at most 1
   * after the mean lunation of that day and at most 2 before it.
   */
  const lunationAt = (epochDay: number): number | null => {
    let lunation = Math.floor(
      (epochDay + EPOCH_JD - MEAN_NEW_MOON_JD) / DAYS_PER_LUNATION,
    );
    if (!(lunation >= FIRST_LUNATION - 1 && lunation <= END_LUNATION + 1)) {
      return null;
    }
    while (startOf(lunation) > epochDay) lunation -= 1;
    while (startOf(lunation + 1) <= epochDay) lunation += 1;

    return lunation >= FIRST_LUNATION && lunation < END_LUNATION
      ? lunation
      : null;
  };

  const fieldsAt = (epochDay: number) => {
    const lunation = lunationAt(epochDay);
    if (lunation === null) {
      throw new RangeError(`Outside the calendar's range: ${epochDay}`);
    }
    const { year, month } = monthOfLunation(lunation);

    return {
      year,
      month,
      monthCode: `M${String(month).padStart(2, "0")}`,
      day: epochDay - startOf(lunation) + 1,
    };
  };

  const daysInMonth = (year: number, month: number): number => {
    const lunation = checkedLunation(year, month);

    return startOf(lunation + 1) - startOf(lunation);
  };

  return {
    get firstEpochDay() {
      return startOf(FIRST_LUNATION);
    },
    get lastEpochDay() {
      return startOf(END_LUNATION) - 1;
    },
    contains: (epochDay) => lunationAt(epochDay) !== null,
    fieldsAt,
    fullFieldsAt(epochDay) {
      const fields = fieldsAt(epochDay);
      const yearStart = startOf(lunationOf(fields.year, 1));
      const daysInYear = startOf(lunationOf(fields.year + 1, 1)) - yearStart;

      return {
        ...fields,
        dayOfYear: epochDay - yearStart + 1,
        daysInMonth: daysInMonth(fields.year, fields.month),
        daysInYear,
        monthsInYear: MONTHS_IN_YEAR,
        inLeapYear: daysInYear > 354,
      };
    },
    ordinalOfMonthCode(_year, monthCode) {
      const month = monthOf(monthCode);
      if (month === null) {
        throw new RangeError(`Invalid Islamic month code: ${monthCode}`);
      }

      return month;
    },
    monthCodeKey,
    daysInMonth,
    regulateDay: clampDay(daysInMonth),
    epochDayOf: (year, month, day) =>
      startOf(checkedLunation(year, month)) + day - 1,
    balanceMonth: (year, month) =>
      balanceFixedMonth(MONTHS_IN_YEAR, year, month),
    monthsBetween: (year0, month0, year1, month1) =>
      fixedMonthsBetween(MONTHS_IN_YEAR, year0, month0, year1, month1),
  };
}

/**
 * Read an ISO date string (`plainDateOf`) as a date of the calendar; `null` for anything
 * `plainDateOf` refuses or a date outside the range.
 *
 * @throws when `criterion` or `options` is not valid
 */
export function readIslamicCrescentDate(
  value: unknown,
  criterion: unknown,
  options: unknown,
): IslamicCrescentCalendarDate | null {
  const calendar = islamicCrescentCalendar(criterion, options);
  const date = plainDateOf(value);
  if (date === null) {
    return null;
  }
  const epochDay = epochDayOfDate(date);

  return calendar.contains(epochDay) ? calendar.fullFieldsAt(epochDay) : null;
}

/**
 * The ISO date of a year, month code and day of the calendar, or `""` when the year is not a whole
 * number from 1438 to 1631, the month code is not `M01` to `M12`, or the month does not have the day.
 *
 * @throws when `criterion` or `options` is not valid
 */
export function buildIslamicCrescentDateFromYear(
  year: unknown,
  monthCode: unknown,
  day: unknown,
  criterion: unknown,
  options: unknown,
): string {
  const calendar = islamicCrescentCalendar(criterion, options);
  const month = monthOf(monthCode);
  if (!isYear(year) || month === null || !Number.isInteger(day)) {
    return "";
  }
  const d = day as number;
  if (d < 1 || d > calendar.daysInMonth(year, month)) {
    return "";
  }

  return isoDateString(calendar.epochDayOf(year, month, d));
}
