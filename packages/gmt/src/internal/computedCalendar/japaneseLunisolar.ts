/*
 * The Japanese lunisolar calendar (kyureki) as GMT uses it: months start on the civil day of the
 * new moon at UTC+9 and are named by the rule of the Tenpo calendar, the last official one. A year
 * has 12 or 13 months of 29 or 30 days; a leap month carries an `L` in its code (`M06L`) and
 * follows the month whose number it repeats. `year` is the ISO year in which the lunar year
 * begins, and there is no era. Japan abolished the calendar from 1873-01-01;
 * official calendars printed its dates until 1909 (NAOJ 暦Wiki, 太陰太陽暦).
 *
 * Every rule comes from the lunisolar engine (`internal/lunisolar`), fed by the year sources in
 * `japanYears.ts`: a generated table for lunar 1888-2102, one source per naming of the months of
 * 2033-34. Outside the table there is no date.
 *
 * `resolution`, the naming of the months of 2033-34, is a required argument with no default: an
 * optional one would work until a date reached lunar 2033 and only then return the sentinel.
 *
 * GMT computes this calendar itself because neither Temporal nor CLDR has an id for it
 * (`japanese` is the Gregorian calendar with eras). A CLDR id that every engine accepts would
 * retire it (requested in CLDR-19974); the calendar-id canary watches.
 */
import type {
  JapaneseLunisolarCalendarDate,
  JapaneseLunisolarResolution,
} from "../../types/japanese-lunisolar-calendar-date";
import { epochDayOfDate, isoDateString } from "../epochDay";
import { plainDateOf } from "../inputChecks";
import { lunisolarCalendar } from "../lunisolar/arithmetic";
import {
  fieldsInYears,
  isoOfEpochDay,
  ordinalOfMonthCode,
} from "../lunisolar/fields";
import { JAPAN_LAST_YEAR, japaneseYearOf } from "../lunisolar/japanYears";
import {
  computeDaysInMonth,
  countDaysBeforeMonth,
} from "../lunisolar/yearData";
import type { ComputedCalendar } from "./contract";

/** A `ComputedCalendar` whose `fieldsAt` gives every field of a Japanese lunisolar date. */
export interface JapaneseLunisolarCalendar extends ComputedCalendar {
  /** @throws RangeError outside `firstEpochDay` to `lastEpochDay` */
  fieldsAt(epochDay: number): JapaneseLunisolarCalendarDate;
}

// 1888-02-12, the first day of lunar 1888, and 2103-02-06, the last day of lunar 2102.
const FIRST_EPOCH_DAY = -29_908;
const LAST_EPOCH_DAY = 48_613;

function japaneseLunisolarCalendar(
  resolution: JapaneseLunisolarResolution,
): JapaneseLunisolarCalendar {
  const yearOf = japaneseYearOf(resolution);
  return {
    ...lunisolarCalendar(yearOf),
    firstEpochDay: FIRST_EPOCH_DAY,
    lastEpochDay: LAST_EPOCH_DAY,
    fieldsAt: (epochDay) => {
      // The shared add reads its start date without checking the range, so this must.
      if (!(epochDay >= FIRST_EPOCH_DAY && epochDay <= LAST_EPOCH_DAY)) {
        throw new RangeError("date outside the Japanese lunisolar table");
      }
      // The last days of lunar 2102 fall in ISO 2103, which the table has no year for.
      const fields = fieldsInYears(
        epochDay,
        Math.min(isoOfEpochDay(epochDay).year, JAPAN_LAST_YEAR),
        yearOf,
      );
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
    },
  };
}

const CALENDARS: Record<
  JapaneseLunisolarResolution,
  JapaneseLunisolarCalendar
> = {
  "leap-month-11": /* @__PURE__ */ japaneseLunisolarCalendar("leap-month-11"),
  "leap-month-7": /* @__PURE__ */ japaneseLunisolarCalendar("leap-month-7"),
  "leap-month-1": /* @__PURE__ */ japaneseLunisolarCalendar("leap-month-1"),
};

/** Whether `resolution` is a primitive string naming one of the three. */
function isResolution(
  resolution: unknown,
): resolution is JapaneseLunisolarResolution {
  return typeof resolution === "string" && Object.hasOwn(CALENDARS, resolution);
}

/** The calendar under `resolution`, or `null` when `resolution` names none. */
export function japaneseLunisolarCalendarOf(
  resolution: unknown,
): JapaneseLunisolarCalendar | null {
  return isResolution(resolution) ? CALENDARS[resolution] : null;
}

/**
 * Read an ISO date string (`plainDateOf`) as a Japanese lunisolar date; `null` for anything
 * `plainDateOf` refuses or an unknown `resolution`.
 *
 * @throws RangeError for a date outside the table; the public function catches it
 */
export function readJapaneseLunisolarDate(
  value: unknown,
  resolution: unknown,
): JapaneseLunisolarCalendarDate | null {
  const calendar = japaneseLunisolarCalendarOf(resolution);
  const date = plainDateOf(value);

  return calendar === null || date === null
    ? null
    : calendar.fieldsAt(epochDayOfDate(date));
}

/**
 * The ISO date of a Japanese lunisolar date given by year, month code and day, or `""` when
 * `resolution` names none, the year or day is not an integer, the month code is not a string, or
 * the day does not exist in the month. It never clamps.
 *
 * @throws RangeError for a year outside the table or a month code the year does not have (an
 * invalid code, `M13`, a leap month the year lacks); the public function catches it
 */
export function buildJapaneseLunisolarDateFromYear(
  year: unknown,
  monthCode: unknown,
  day: unknown,
  resolution: unknown,
): string {
  if (
    !isResolution(resolution) ||
    !Number.isInteger(year) ||
    !Number.isInteger(day) ||
    typeof monthCode !== "string"
  ) {
    return "";
  }
  const data = japaneseYearOf(resolution)(year as number);
  const month = ordinalOfMonthCode(data, monthCode, "reject");
  const d = day as number;
  if (d < 1 || d > computeDaysInMonth(data.monthLengths, month)) {
    return "";
  }

  return isoDateString(
    data.newYearEpochDays +
      countDaysBeforeMonth(data.monthLengths, month) +
      d -
      1,
  );
}
