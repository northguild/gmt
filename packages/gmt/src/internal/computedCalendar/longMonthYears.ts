/*
 * A solar calendar of twelve months from a fixed rule: some leading months of 31 days, month 11 of
 * 29 or 30, the rest of 30, and one month that takes the leap day. Each calendar of this shape is
 * its own `LongMonthRule`; a year is a leap year when it starts 366 days before the next one. One
 * day of the calendar is one ISO civil day, so epoch days (`internal/epochDay.ts`) map both ways
 * with closed formulas: no table, no loop and no astronomy.
 */
import { clampDay } from "./clampDay";
import {
  epochDayOf,
  isoFieldsOf,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../epochDay";
import { balanceFixedMonth, fixedMonthsBetween } from "./fixedMonths";
import { monthCodeKey } from "./monthCode";
import {
  ordinalOfSolarMonthCode,
  type SolarMonthsCalendar,
  type SolarMonthsDate,
} from "./solarMonths";

const floor = Math.floor;
const MONTHS_IN_YEAR = 12;

/** What tells one calendar of this shape from another. */
export interface LongMonthRule {
  /** Leading months of 31 days. */
  longMonths: 5 | 6;
  /** Days of month 11 in a common year. */
  month11Days: 29 | 30;
  /** The month that takes the extra day of a leap year. */
  leapMonth: 11 | 12;
  /** Epoch day on which `year` starts. */
  yearStart(year: number): number;
  /** The year that holds `epochDay`. */
  yearOf(epochDay: number): number;
}

/** Years that start on one Gregorian month and day; year `y` starts in Gregorian `y + offset`. */
export function fixedStartYears(
  offset: number,
  month: number,
  day: number,
): Pick<LongMonthRule, "yearStart" | "yearOf"> {
  return {
    yearStart: (year) => epochDayOf(year + offset, month, day),
    yearOf(epochDay) {
      const [year, isoMonth, isoDay] = isoFieldsOf(epochDay);
      const begun = isoMonth > month || (isoMonth === month && isoDay >= day);

      return year - offset - (begun ? 0 : 1);
    },
  };
}

/** The calendar of one rule; every member is O(1). */
export function longMonthCalendar(rule: LongMonthRule): SolarMonthsCalendar {
  const { longMonths, month11Days, leapMonth, yearStart, yearOf } = rule;

  const isLeap = (year: number): boolean =>
    yearStart(year + 1) - yearStart(year) === 366;

  const daysInMonth = (year: number, month: number): number => {
    if (month <= longMonths) {
      return 31;
    }
    const extra = month === leapMonth && isLeap(year) ? 1 : 0;

    return (month === 11 ? month11Days : 30) + extra;
  };

  const daysBeforeMonth = (year: number, month: number): number => {
    const days = 30 * (month - 1) + Math.min(month - 1, longMonths);

    return month === MONTHS_IN_YEAR ? days + daysInMonth(year, 11) - 30 : days;
  };

  const fullFieldsAt = (epochDay: number): SolarMonthsDate => {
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
      monthsInYear: MONTHS_IN_YEAR,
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
      const month = ordinalOfSolarMonthCode(monthCode);
      if (month === null) {
        throw new RangeError(`Invalid month code: ${monthCode}`);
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
