import { epochDayOf } from "../epochDay";
import {
  chinaYearData,
  koreaYearData,
  LAST_TABLE_YEAR,
  MODERN_YEAR_DATA_START,
  QING_YEAR_DATA_START,
  qingYearData,
} from "./yearTables";

/** The two lunisolar calendars GMT computes itself. */
export type Lunisolar = "chinese" | "dangi";

/** One lunisolar year, as the tables and the mean-motion rule give it. */
export interface LunisolarYear {
  /** Epoch day (days from 1970-01-01) of the year's first day. */
  readonly newYearEpochDays: number;
  /** Bits 0-12: a set bit means that ordinal month has 30 days, a clear one 29. */
  readonly monthLengths: number;
  /** Ordinal of the leap month (it follows the common month of the ordinal before it), or 0. */
  readonly leapMonth: number;
}

const MILLI_IN_HOUR = 3_600_000;
const MILLI_IN_UTC_DAY = 86_400_000;

/**
 * The year range the engine reads: Temporal's date range (-271821-04-19 to +275760-09-13, TC39
 * `ISODateWithinLimits`) plus a margin for the arithmetic that steps a year past either end
 * before it throws. Inside it every product below stays under `Number.MAX_SAFE_INTEGER`
 * (about 8.64e15 ms at the upper end, against 9.007e15).
 */
const MIN_YEAR = -271_830;
const MAX_YEAR = 275_770;

// ICU4X `east_asian_traditional/simple.rs`: the mean-motion rule counts in milliseconds since
// the Unix epoch. The mean Gregorian year, and a twelfth of it for each major solar term.
const MEAN_YEAR_MILLI = (146_097 * MILLI_IN_UTC_DAY) / 400;
const MEAN_SOLAR_TERM_MILLI = MEAN_YEAR_MILLI / 12;
// 29.5305888531 days, cut to whole milliseconds as ICU4X does.
const MEAN_SYNODIC_MONTH_MILLI = 2_551_442_876;
// The winter solstice at 1999-12-22T07:44Z.
const SOLSTICE_EPOCH_MILLI = 945_848_640_000;
// The new moon at 2000-01-06T18:14Z.
const NEW_MOON_EPOCH_MILLI = 947_182_440_000;
// Beijing mean time before 1912: UTC+1397/180 hours.
const BEIJING_UTC_OFFSET_MILLI = (1397 * MILLI_IN_HOUR) / 180;

/** The days from ISO January 19 to New Year are 6 bits at bit 17 of a packed year. */
function unpackYearData(
  yearData: string,
  startYear: number,
  year: number,
): LunisolarYear | undefined {
  const index = (year - startYear) * 5;
  if (index >= 0 && index < yearData.length) {
    const packed = Number.parseInt(yearData.slice(index, index + 5), 36);
    return {
      newYearEpochDays: epochDayOf(year, 1, 19) + (packed >> 17),
      monthLengths: packed & 0x1fff,
      leapMonth: (packed >> 13) & 0xf,
    };
  }
  return undefined;
}

/** Days in the ordinal `month` (1-13): 30 for a set bit, 29 for a clear one. */
export function computeDaysInMonth(
  monthLengths: number,
  month: number,
): number {
  return 29 + ((monthLengths >> (month - 1)) & 1);
}

/** Days in the ordinal months before `month`. */
export function countDaysBeforeMonth(
  monthLengths: number,
  month: number,
): number {
  let days = 0;
  for (let monthBefore = 1; monthBefore < month; monthBefore++) {
    days += computeDaysInMonth(monthLengths, monthBefore);
  }
  return days;
}

/**
 * ICU4X's simple rule, after the píngqì rule of the Ming dynasty: solar terms follow the mean
 * Gregorian year and new moons the mean synodic month, each counted in local time from a moment
 * near 2000. Ported from fullcalendar/temporal-polyfill#132. The loops run once per month of one
 * year (at most 14 steps).
 */
function computeMeanYearData(
  utcOffsetMilli: number,
  year: number,
): LunisolarYear {
  // The winter solstice falls in month 11 of the year before.
  let solarTermMilli = findPeriodOnOrBefore(
    epochDayOf(year, 1, 1) - 1,
    SOLSTICE_EPOCH_MILLI + utcOffsetMilli,
    MEAN_YEAR_MILLI,
  );
  let newMoonMilli = findPeriodOnOrBefore(
    milliToEpochDays(solarTermMilli),
    NEW_MOON_EPOCH_MILLI + utcOffsetMilli,
    MEAN_SYNODIC_MONTH_MILLI,
  );
  let nextNewMoonMilli = newMoonMilli + MEAN_SYNODIC_MONTH_MILLI;
  let solarTerm = -2;
  // Between two winter solstices, only the first month with no major solar term is a leap month.
  let hadLeapMonth = false;

  function isLeapMonth(): boolean {
    return (
      !hadLeapMonth &&
      milliToEpochDays(nextNewMoonMilli) <= milliToEpochDays(solarTermMilli)
    );
  }

  function moveToNextMonth(): void {
    if (isLeapMonth()) {
      hadLeapMonth = true;
    } else {
      solarTerm++;
      solarTermMilli += MEAN_SOLAR_TERM_MILLI;
    }
    newMoonMilli = nextNewMoonMilli;
    nextNewMoonMilli += MEAN_SYNODIC_MONTH_MILLI;
  }

  // Skip month 11, month 12 and a leap month after either.
  while (solarTerm < 0 || isLeapMonth()) {
    moveToNextMonth();
  }

  const newYearEpochDays = milliToEpochDays(newMoonMilli);
  let monthLengths = 0;
  let leapMonth = 0;

  while (solarTerm < 12 || isLeapMonth()) {
    if (
      milliToEpochDays(nextNewMoonMilli) - milliToEpochDays(newMoonMilli) ===
      30
    ) {
      monthLengths |= 1 << (solarTerm + (leapMonth === 0 ? 0 : 1));
    }
    if (isLeapMonth()) {
      leapMonth = solarTerm + 1;
    }
    moveToNextMonth();
  }

  return { newYearEpochDays, monthLengths, leapMonth };
}

/** The latest moment `base + n * period` that falls on or before the given day's end. */
function findPeriodOnOrBefore(
  epochDays: number,
  baseMilli: number,
  periodMilli: number,
): number {
  return (
    baseMilli +
    Math.floor(
      ((epochDays + 1) * MILLI_IN_UTC_DAY - 1 - baseMilli) / periodMilli,
    ) *
      periodMilli
  );
}

function milliToEpochDays(milli: number): number {
  return Math.floor(milli / MILLI_IN_UTC_DAY);
}

function computeYear(calendar: Lunisolar, year: number): LunisolarYear {
  const modernYearData = calendar === "chinese" ? chinaYearData : koreaYearData;
  const modernUtcOffsetMilli = (calendar === "chinese" ? 8 : 9) * MILLI_IN_HOUR;
  const fromTable = unpackYearData(
    modernYearData,
    MODERN_YEAR_DATA_START,
    year,
  );
  if (fromTable !== undefined) {
    return fromTable;
  }
  if (year < MODERN_YEAR_DATA_START) {
    return (
      unpackYearData(qingYearData, QING_YEAR_DATA_START, year) ??
      computeMeanYearData(BEIJING_UTC_OFFSET_MILLI, year)
    );
  }
  return computeMeanYearData(modernUtcOffsetMilli, year);
}

/** Years inside 1900-2102 are kept for good; the others are kept in a small, bounded cache. */
const TABLE_CACHE: Record<Lunisolar, Map<number, LunisolarYear>> = {
  chinese: new Map(),
  dangi: new Map(),
};
const OUTSIDE_CACHE: Record<Lunisolar, Map<number, LunisolarYear>> = {
  chinese: new Map(),
  dangi: new Map(),
};
const OUTSIDE_CACHE_LIMIT = 512;

/**
 * The year data of `year` (the related ISO year, Intl era/monthCode §1.1 Table 1) in `calendar`.
 * Memoized; O(1) amortized.
 *
 * @throws RangeError for a year outside Temporal's date range plus a margin
 */
export function lunisolarYear(
  calendar: Lunisolar,
  year: number,
): LunisolarYear {
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    throw new RangeError("year outside Temporal's date range");
  }
  const inTable = year >= QING_YEAR_DATA_START && year <= LAST_TABLE_YEAR;
  const cache = inTable ? TABLE_CACHE[calendar] : OUTSIDE_CACHE[calendar];
  const cached = cache.get(year);
  if (cached !== undefined) {
    return cached;
  }
  const computed = computeYear(calendar, year);
  if (!inTable && cache.size >= OUTSIDE_CACHE_LIMIT) {
    cache.clear();
  }
  cache.set(year, computed);
  return computed;
}

/** Months in `year`: 13 with a leap month, else 12. */
export function monthsInYearOf(calendar: Lunisolar, year: number): number {
  return lunisolarYear(calendar, year).leapMonth === 0 ? 12 : 13;
}
