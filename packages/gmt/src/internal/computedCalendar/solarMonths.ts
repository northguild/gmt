/*
 * A solar calendar read from a table of month starts: twelve months a year, each of whatever length
 * the table gives it, with no leap month and no skipped or repeated day. The table is a parameter,
 * so one core serves every such calendar. A lookup is O(1) (`periodIndexOf`).
 *
 * The types and the read and build helpers here also serve calendars with a fixed rule and no table
 * (`longMonthYears.ts`).
 */
import { epochDayOfDate, isoDateString, periodIndexOf } from "../epochDay";
import { plainDateOf } from "../inputChecks";
import { clampDay } from "./clampDay";
import type { ComputedCalendar } from "./contract";
import { balanceFixedMonth, fixedMonthsBetween } from "./fixedMonths";
import { monthCodeKey, readMonthCode } from "./monthCode";

const MONTHS_IN_YEAR = 12;

/** Every field of a date in a solar calendar of twelve months. */
export interface SolarMonthsDate {
  year: number;
  month: number;
  monthCode: string;
  day: number;
  dayOfYear: number;
  daysInMonth: number;
  daysInYear: number;
  monthsInYear: number;
  inLeapYear: boolean;
}

/** A `ComputedCalendar` with every field of a date. */
export type SolarMonthsCalendar = ComputedCalendar & {
  /** @throws RangeError outside `firstEpochDay` to `lastEpochDay` */
  fullFieldsAt(epochDay: number): SolarMonthsDate;
};

/** What one calendar is made of. */
export interface SolarMonthsData {
  /** The first day of `M01` of `firstYear`. */
  firstEpochDay: number;
  /** The last day of the last whole year the calendar reads. */
  lastEpochDay: number;
  /** The year that begins on `firstEpochDay`. */
  firstYear: number;
  /**
   * The first day of each month from `firstEpochDay`, ascending, then the day after the last one.
   * It may run past `lastEpochDay`. Called once, on first use.
   */
  monthStarts: () => Int32Array;
}

/** The calendar of one table; every member is O(1) after `monthStarts`. */
export function solarMonthsCalendar(
  data: SolarMonthsData,
): SolarMonthsCalendar {
  const { firstEpochDay, lastEpochDay, firstYear, monthStarts } = data;
  let table: Int32Array | undefined;
  const starts = (): Int32Array => (table ??= monthStarts());

  /** The table index of a month; throws RangeError for a month the table does not hold. */
  const indexOf = (year: number, month: number): number => {
    const index = MONTHS_IN_YEAR * (year - firstYear) + month - 1;
    if (!(index >= 0 && index < starts().length - 1)) {
      throw new RangeError("month outside the table");
    }

    return index;
  };

  const epochDayOf = (year: number, month: number, day: number): number =>
    starts()[indexOf(year, month)] + day - 1;

  const daysInMonth = (year: number, month: number): number => {
    const index = indexOf(year, month);

    return starts()[index + 1] - starts()[index];
  };

  const fullFieldsAt = (epochDay: number): SolarMonthsDate => {
    if (!(epochDay >= firstEpochDay && epochDay <= lastEpochDay)) {
      throw new RangeError("date outside the calendar's range");
    }
    const index = periodIndexOf(starts(), epochDay);
    const year = firstYear + Math.floor(index / MONTHS_IN_YEAR);
    const month = (index % MONTHS_IN_YEAR) + 1;
    const yearStart = starts()[index - month + 1];
    const daysInYear = starts()[index - month + 1 + MONTHS_IN_YEAR] - yearStart;

    return {
      year,
      month,
      monthCode: `M${String(month).padStart(2, "0")}`,
      day: epochDay - starts()[index] + 1,
      dayOfYear: epochDay - yearStart + 1,
      daysInMonth: daysInMonth(year, month),
      daysInYear,
      monthsInYear: MONTHS_IN_YEAR,
      inLeapYear: daysInYear === 366,
    };
  };

  return Object.freeze({
    firstEpochDay,
    lastEpochDay,
    fullFieldsAt,
    fieldsAt(epochDay: number) {
      const { year, month, monthCode, day } = fullFieldsAt(epochDay);

      return { year, month, monthCode, day };
    },
    // Every year has `M01` to `M12`, so `overflow` never changes the answer.
    ordinalOfMonthCode(_year: number, monthCode: string) {
      const month = ordinalOfSolarMonthCode(monthCode);
      if (month === null) {
        throw new RangeError("invalid month code");
      }

      return month;
    },
    monthCodeKey,
    daysInMonth,
    regulateDay: clampDay(daysInMonth),
    epochDayOf,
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
export function ordinalOfSolarMonthCode(monthCode: unknown): number | null {
  const parts = readMonthCode(monthCode);

  return parts === null || parts.isLeap || parts.number > MONTHS_IN_YEAR
    ? null
    : parts.number;
}

/**
 * Read an ISO date string (`plainDateOf`) as a date of `calendar`; `null` with no calendar, for
 * anything `plainDateOf` refuses, or for a date outside the calendar's range.
 */
export function readSolarDate(
  calendar: SolarMonthsCalendar | null,
  value: unknown,
): SolarMonthsDate | null {
  const date = plainDateOf(value);
  if (calendar === null || date === null) {
    return null;
  }
  const epochDay = epochDayOfDate(date);

  return epochDay >= calendar.firstEpochDay && epochDay <= calendar.lastEpochDay
    ? calendar.fullFieldsAt(epochDay)
    : null;
}

/**
 * The ISO date of a date of `calendar` given by year, month code and day, or `""` with no calendar,
 * when the year or day is not an integer, the month code is not `M01` to `M12`, the day does not
 * exist, or the date is outside the calendar's range.
 */
export function buildSolarDate(
  calendar: SolarMonthsCalendar | null,
  year: unknown,
  monthCode: unknown,
  day: unknown,
): string {
  const month = ordinalOfSolarMonthCode(monthCode);
  if (
    calendar === null ||
    month === null ||
    !Number.isInteger(year) ||
    !Number.isInteger(day)
  ) {
    return "";
  }
  try {
    const y = year as number;
    const d = day as number;
    if (d < 1 || d > calendar.daysInMonth(y, month)) {
      return "";
    }
    const epochDay = calendar.epochDayOf(y, month, d);

    return epochDay >= calendar.firstEpochDay &&
      epochDay <= calendar.lastEpochDay
      ? isoDateString(epochDay)
      : "";
  } catch {
    return "";
  }
}
