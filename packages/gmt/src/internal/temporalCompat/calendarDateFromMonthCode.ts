import {
  isLunisolar,
  lunisolarDateFromFields,
  lunisolarYear,
} from "../lunisolar";
import { monthCodeOfOrdinal } from "../lunisolar/fields";
import { computeDaysInMonth, monthsInYearOf } from "../lunisolar/yearData";
import { Temporal } from "../temporal";

/** TC39 `ISODateWithinLimits`: the first and last representable dates. */
const LIMITS = ["-271821-04-19", "+275760-09-13"] as const;
const MONTH_CODE = /^M(\d{2})(L?)$/;

/** The calendar year of the first and the last representable date. */
function edgeYears(calendarId: string): readonly [number, number] {
  const [first, last] = LIMITS.map(
    (limit) => Temporal.PlainDate.from(limit).withCalendar(calendarId).year,
  );
  return [first as number, last as number];
}

/**
 * The date of `day` of `monthCode` in calendar year `year`, or null when that year has no such
 * month (M05L in a common Hebrew year, M13 in iso8601) or that month no such day, and for a date
 * beyond Temporal's range limit in a calendar year the limit cuts. Throws a RangeError when the
 * calendar year lies wholly outside Temporal's range, or `monthCode` is not a month code.
 *
 * The date is resolved with `overflow: "reject"` (Temporal's `PlainDate.from` for other
 * calendars, GMT's own engine for `chinese` and `dangi`), so nothing is
 * constrained: a date that does not exist is `null`, as RFC 5545 §3.3.10 and RFC 7529 §4.1 skip it.
 *
 * @returns the date as an ISO-calendar PlainDate, or null
 */
export function calendarDateFromMonthCode(
  calendarId: string,
  year: number,
  monthCode: string,
  day: number,
): Temporal.PlainDate | null {
  if (!MONTH_CODE.test(monthCode)) {
    throw new RangeError(`Invalid month code: ${monthCode}`);
  }
  if (isLunisolar(calendarId)) {
    return lunisolarDateFromMonthCode(calendarId, year, monthCode, day);
  }
  try {
    return Temporal.PlainDate.from(
      { calendar: calendarId, year, monthCode, day },
      { overflow: "reject" },
    ).withCalendar("iso8601");
  } catch (error) {
    if (!(error instanceof RangeError)) {
      throw error;
    }
    // A year that holds a date of the range has no such month or day, or the date lies past a
    // limit (15 Sivan of Hebrew 279517 falls after +275760-09-13): not a representable date.
    const [first, last] = edgeYears(calendarId);
    if (year >= first && year <= last) {
      return null;
    }
    throw error;
  }
}

/**
 * `chinese` and `dangi` from the GMT engine, never the host (the compat exception for these two
 * calendars). Intl era/monthCode §4.1.20 with `reject`: a leap month the year lacks, a month past
 * the year's last or a day past the month's last is null; a year outside the engine's range throws.
 */
function lunisolarDateFromMonthCode(
  calendar: "chinese" | "dangi",
  year: number,
  monthCode: string,
  day: number,
): Temporal.PlainDate | null {
  lunisolarYear(calendar, year); // RangeError when the year is wholly outside the range
  try {
    return Temporal.PlainDate.from(
      lunisolarDateFromFields(calendar, { year, monthCode, day }, "reject"),
    );
  } catch (error) {
    if (error instanceof RangeError) {
      return null;
    }
    throw error;
  }
}

/**
 * The days `monthCode` has in calendar year `year`, or 0 when that year has no such month. The
 * year must hold a date of Temporal's range. The month that contains the first representable date
 * has no readable day 1, so its length is read from that date.
 */
export function daysInCalendarMonth(
  calendarId: string,
  year: number,
  monthCode: string,
): number {
  if (isLunisolar(calendarId)) {
    const data = lunisolarYear(calendarId, year);
    for (let month = 1; month <= monthsInYearOf(data); month++) {
      if (monthCodeOfOrdinal(month, data.leapMonth) === monthCode) {
        return computeDaysInMonth(data.monthLengths, month);
      }
    }
    return 0;
  }
  const days = daysInMonthCode(calendarId, year, monthCode);
  if (days > 0) {
    return days;
  }
  const first = Temporal.PlainDate.from(LIMITS[0]).withCalendar(calendarId);

  return first.year === year && first.monthCode === monthCode
    ? first.daysInMonth
    : 0;
}

/**
 * The years read for a month code's longest length. Thirty-three years hold a leap year of every
 * calendar GMT accepts (the Persian cycle, the longest, is 33 years) and a complete Hebrew year,
 * whose Heshvan and Kislev have 30 days.
 */
const CYCLE_YEARS = 33;
/** The span starts in the calendar year of this date, far from the range limits. */
const CYCLE_START = "2000-01-01";

const longestDays = new Map<string, number>();

/** The days in `monthCode` of `year`, or 0 when that year has no such month. */
function daysInMonthCode(
  calendarId: string,
  year: number,
  monthCode: string,
): number {
  try {
    return Temporal.PlainDate.from(
      { calendar: calendarId, year, monthCode, day: 1 },
      { overflow: "reject" },
    ).daysInMonth;
  } catch (error) {
    if (error instanceof RangeError) {
      return 0;
    }
    throw error;
  }
}

/**
 * The most days `monthCode` has in any year of `calendarId`: 30 for Hebrew `M01`, 6 for `M13` in
 * `ethioaa`, 29 for `M02` in `islamic-civil`. It is read from the calendar over one cycle of years
 * (`CYCLE_YEARS`), never from a table, and kept per calendar and month code. 0 when no year of the
 * cycle has the month (`M13` in iso8601).
 */
export function longestDayOfMonthCode(
  calendarId: string,
  monthCode: string,
): number {
  const key = `${calendarId} ${monthCode}`;
  const known = longestDays.get(key);
  if (known !== undefined) {
    return known;
  }

  if (isLunisolar(calendarId)) {
    const longestLunisolar = longestLunisolarDays(calendarId, monthCode);
    longestDays.set(key, longestLunisolar);
    return longestLunisolar;
  }

  const first =
    Temporal.PlainDate.from(CYCLE_START).withCalendar(calendarId).year;
  let longest = 0;
  for (let year = first; year < first + CYCLE_YEARS; year++) {
    longest = Math.max(longest, daysInMonthCode(calendarId, year, monthCode));
  }
  longestDays.set(key, longest);

  return longest;
}

/** Years read for a lunisolar month code: the table range 1900-2102 plus the margin either side. */
const LUNISOLAR_FIRST_YEAR = 1900 - 400;
const LUNISOLAR_LAST_YEAR = 2102 + 400;

const lunisolarLongest = new Map<string, ReadonlyMap<string, number>>();

/**
 * The most days each month code has in any year from 1900 to 2102 and 400 years past each end (the
 * engine's mean-motion years, longer than a 19-year Metonic cycle many times over), read from
 * `lunisolarYear` in one pass per calendar so the engine's year cache is touched once. A month
 * code no such year has is absent.
 */
function lunisolarLongestByCode(
  calendar: "chinese" | "dangi",
): ReadonlyMap<string, number> {
  const known = lunisolarLongest.get(calendar);
  if (known !== undefined) {
    return known;
  }
  const longest = new Map<string, number>();
  for (let year = LUNISOLAR_FIRST_YEAR; year <= LUNISOLAR_LAST_YEAR; year++) {
    const data = lunisolarYear(calendar, year);
    for (let month = 1; month <= monthsInYearOf(data); month++) {
      const code = monthCodeOfOrdinal(month, data.leapMonth);
      const days = computeDaysInMonth(data.monthLengths, month);
      if (days > (longest.get(code) ?? 0)) {
        longest.set(code, days);
      }
    }
  }
  lunisolarLongest.set(calendar, longest);
  return longest;
}

/** The most days `monthCode` has in any scanned year of `calendar`; 0 when none has the month. */
function longestLunisolarDays(
  calendar: "chinese" | "dangi",
  monthCode: string,
): number {
  return lunisolarLongestByCode(calendar).get(monthCode) ?? 0;
}
