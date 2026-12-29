/*
 * What the lunisolar calendars read from a year table that ends share: nothing past the last table
 * year is read, so a date, a start or a result out there is refused.
 */
import type { ComputedCalendar } from "./contract";
import { lunisolarCalendar } from "../lunisolar/arithmetic";
import {
  fieldsInYears,
  isoOfEpochDay,
  type LunisolarFields,
} from "../lunisolar/fields";
import type { LunisolarYearSource } from "../lunisolar/yearData";

/** The fields of a date of a table calendar. */
export interface TableLunisolarFields extends LunisolarFields {
  /** Day of the year, from 1. */
  dayOfYear: number;
}

/** A `ComputedCalendar` with every field of a date. */
export interface TableLunisolarCalendar extends ComputedCalendar {
  /** @throws RangeError outside `firstEpochDay` to `lastEpochDay` */
  fieldsAt(epochDay: number): TableLunisolarFields;
}

/** Where a year table ends, and the first day the calendar reads. */
export interface YearTableRange {
  firstEpochDay: number;
  /** The last day of `lastYear`. */
  lastEpochDay: number;
  /** The last year `yearOf` gives. */
  lastYear: number;
}

/**
 * The fields of a date of the calendar whose years `yearOf` gives, over `range` alone. A function
 * that only reads dates uses this, so it does not carry the calendar's arithmetic.
 *
 * The function it returns throws RangeError outside `firstEpochDay` to `lastEpochDay`.
 */
export function tableFieldsReader(
  yearOf: LunisolarYearSource,
  { firstEpochDay, lastEpochDay, lastYear }: YearTableRange,
): TableLunisolarCalendar["fieldsAt"] {
  return (epochDay) => {
    // The shared add reads its start date without checking the range, so this must.
    if (!(epochDay >= firstEpochDay && epochDay <= lastEpochDay)) {
      throw new RangeError("date outside the calendar's year table");
    }
    // The last days of `lastYear` fall in the next ISO year, which the table has no year for.
    const fields = fieldsInYears(
      epochDay,
      Math.min(isoOfEpochDay(epochDay).year, lastYear),
      yearOf,
    );
    // fallow-ignore-next-line code-duplication -- the same nine fields as suriyayatra.ts, which adds its own to them
    return {
      year: fields.year,
      month: fields.month,
      monthCode: fields.monthCode,
      day: fields.day,
      dayOfYear: epochDay - yearOf(fields.year).newYearEpochDays + 1,
      daysInMonth: fields.daysInMonth,
      daysInYear: fields.daysInYear,
      monthsInYear: fields.monthsInYear,
      inLeapYear: fields.inLeapYear,
    };
  };
}

/** The calendar whose years `yearOf` gives, over `range` alone. */
export function tableLunisolarCalendar(
  yearOf: LunisolarYearSource,
  range: YearTableRange,
): TableLunisolarCalendar {
  return {
    ...lunisolarCalendar(yearOf),
    firstEpochDay: range.firstEpochDay,
    lastEpochDay: range.lastEpochDay,
    fieldsAt: tableFieldsReader(yearOf, range),
  };
}
