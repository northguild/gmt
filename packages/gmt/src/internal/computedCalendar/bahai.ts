/*
 * The Baháʼí (Badíʿ) calendar as GMT uses it: eighteen months of 19 days (`M01` to `M18`), the
 * intercalary days Ayyám-i-Há (`M18L`, 4 or 5 days), then ʿAláʾ (`M19`, 19 days). A year starts at
 * Naw-Rúz, the Badíʿ day in which the March equinox falls at Tehran, so the length of Ayyám-i-Há is
 * what lies between two equinoxes and no arithmetic rule gives it.
 *
 * A Badíʿ day runs from sunset to sunset. It is read as the ISO date on which it ends, the date
 * that holds its daylight part, as the World Centre's own table does.
 *
 * Sources: Kitáb-i-Aqdas, paragraph 16, Questions and Answers 35 (the equinox counts for the day
 * "even should this occur no more than one minute before sunset") and notes 25 to 28; Universal
 * House of Justice, message of 10 July 2014 (one worldwide practice from 172 BE, Tehran as the
 * point); Baháʼí World Centre, "Badíʿ dates 172 to 221 BE", which this core reproduces in full. The
 * months follow Intl era/monthCode: an extra month takes the code of the month before it plus `L`
 * and every common month keeps its number, so the nineteenth month stays `M19`.
 *
 * GMT computes this calendar itself because no CLDR id exists for it (requested in CLDR-7710). A
 * CLDR type that every engine accepts would retire it; the calendar-id canary watches for that.
 */
import {
  deltaTSecondsAt,
  EPOCH_JD,
  SECONDS_PER_DAY,
} from "../astronomy/deltaT";
import { sunPositionAt } from "../astronomy/sunLongitude";
import { sunsetUT } from "../astronomy/sunset";
import {
  epochDayOf as epochDayOfIsoFields,
  epochDayOfDate,
  isoDateString,
  isoFieldsOf,
} from "../epochDay";
import { plainDateOf } from "../inputChecks";
import type { ComputedCalendar } from "./contract";
import { balanceFixedMonth, fixedMonthsBetween } from "./fixedMonths";
import { clampDay } from "./clampDay";
import { monthCodeKey, readMonthCode } from "./monthCode";

const floor = Math.floor;
const DAYS_IN_MONTH = 19;
const MONTHS_IN_YEAR = 20;
/** Ordinal month of Ayyám-i-Há, after the eighteen months `M01` to `M18`. */
const INTERCALARY_MONTH = 19;
/** Days before Ayyám-i-Há: eighteen months of 19 days. */
const DAYS_BEFORE_INTERCALARY = 342;
/** Days of a year outside Ayyám-i-Há: nineteen months of 19 days. */
const DAYS_OF_COMMON_MONTHS = 361;
/** Badíʿ year 1 began in March 1844, so year y begins in ISO year y + 1843. */
const ISO_YEAR_OFFSET = 1843;

/**
 * The years GMT reads. Before 172 BE the communities of the East and the West kept different dates,
 * so one answer would be wrong for one of them. 361 BE ends the first Kull-i-Shayʼ (19 times 19
 * years). The World Centre has published the dates up to 221 BE; the later ones are computed by the
 * same rule.
 */
const FIRST_YEAR = 172;
const LAST_YEAR = 361;

/** Epoch day of 172 BE, 1 Bahá (ISO 2015-03-21). */
export const BAHAI_FIRST_EPOCH_DAY = 16_515;
/** Epoch day of 361 BE, 19 ʿAláʾ (ISO 2205-03-20). */
export const BAHAI_LAST_EPOCH_DAY = 85_910;

/**
 * The city point of Tehran (GeoNames 112931) on a sea-level horizon. The World Centre takes its
 * point "from the World Geodetic System 1984" and prints no coordinates. With this module's Sun
 * series, its table needs a longitude east of about 51.393 for the start of 183 BE and west of about
 * 51.71 for that of 216 BE. Do not replace the point with the often-used 51.389 E, or lower the
 * horizon for the city's height of about 1,200 m: either one moves 183 BE to the wrong day here.
 */
const TEHRAN_LATITUDE = 35.6944;
const TEHRAN_LONGITUDE = 51.4215;

/** Every field of a Baháʼí date. */
export interface BahaiFields {
  /** Badíʿ year (BE), 172 to 361. */
  year: number;
  /** Ordinal month, 1 to 20: 19 is Ayyám-i-Há and 20 is ʿAláʾ. */
  month: number;
  /** `M01` to `M18`, `M18L` for Ayyám-i-Há, `M19` for ʿAláʾ. */
  monthCode: string;
  day: number;
  dayOfYear: number;
  daysInMonth: number;
  daysInYear: number;
  /** Whether Ayyám-i-Há has 5 days. */
  inLeapYear: boolean;
}

/**
 * The Julian Day in UT of sunset at Tehran on the ISO date `epochDay` names: the moment the Badíʿ
 * day read as that date ends.
 */
export function tehranSunsetUT(epochDay: number): number {
  const jd0 = epochDay + EPOCH_JD;

  return sunsetUT(jd0, TEHRAN_LATITUDE, TEHRAN_LONGITUDE, deltaTSecondsAt(jd0));
}

/** Whether the March equinox has come by Tehran's sunset on a day of 19 to 22 March. */
function isEquinoxBySunset(epochDay: number): boolean {
  const sunset = tehranSunsetUT(epochDay);
  const { longitude } = sunPositionAt(
    sunset + deltaTSecondsAt(sunset) / SECONDS_PER_DAY,
  );

  // Within days of the equinox the longitude is just above 0 after it and just below 360 before.
  return longitude < 180;
}

/** First days already computed, indexed from `FIRST_YEAR`; never more than the 191 years read. */
const yearStarts: (number | undefined)[] = [];

/**
 * The epoch day of 1 Bahá of `year`: the first of 19 to 22 March whose sunset at Tehran finds the
 * equinox past. In no year from 172 to 362 does the equinox come within 6 seconds of that sunset.
 * The year after the last one is defined too, as the end of the last one.
 *
 * Cost: at most four dates of five Sun positions each, once per year.
 *
 * @throws RangeError for a year that is not a whole number from 172 to 362
 */
export function nawRuzEpochDay(year: number): number {
  if (!Number.isInteger(year) || year < FIRST_YEAR || year > LAST_YEAR + 1) {
    throw new RangeError(`Outside the Baháʼí calendar's range: ${year}`);
  }
  const known = yearStarts[year - FIRST_YEAR];
  if (known !== undefined) {
    return known;
  }
  const first = epochDayOfIsoFields(year + ISO_YEAR_OFFSET, 3, 19);
  for (let epochDay = first; epochDay <= first + 3; epochDay++) {
    if (isEquinoxBySunset(epochDay)) {
      yearStarts[year - FIRST_YEAR] = epochDay;
      return epochDay;
    }
  }
  throw new RangeError(`No equinox from 19 to 22 March in year ${year}`);
}

/**
 * Days in Ayyám-i-Há of `year`: 4, or 5 in a year of 366 days.
 * @throws RangeError for a year outside 172 to 361
 */
export function intercalaryDays(year: number): number {
  return (
    nawRuzEpochDay(year + 1) - nawRuzEpochDay(year) - DAYS_OF_COMMON_MONTHS
  );
}

/** 19 for every month but ordinal month 19, Ayyám-i-Há. */
function bahaiDaysInMonth(year: number, month: number): number {
  return month === INTERCALARY_MONTH ? intercalaryDays(year) : DAYS_IN_MONTH;
}

/**
 * The epoch day of Baháʼí `year`, ordinal `month`, `day`; the month and day are already in range.
 * @throws RangeError for a year outside 172 to 361
 */
function bahaiEpochDayOf(year: number, month: number, day: number): number {
  if (year > LAST_YEAR) {
    throw new RangeError(`Outside the Baháʼí calendar's range: ${year}`);
  }
  const daysBeforeMonth =
    month > INTERCALARY_MONTH
      ? DAYS_BEFORE_INTERCALARY + intercalaryDays(year)
      : DAYS_IN_MONTH * (month - 1);

  return nawRuzEpochDay(year) + daysBeforeMonth + day - 1;
}

/** The month code of an ordinal month, 1 to 20. */
function monthCodeOf(month: number): string {
  if (month === INTERCALARY_MONTH) {
    return "M18L";
  }
  const number = month > INTERCALARY_MONTH ? month - 1 : month;

  return `M${String(number).padStart(2, "0")}`;
}

/**
 * The ordinal month of a month code, or `null` for any code the calendar does not have. Every year
 * has all 20 months, so the year does not matter.
 */
function ordinalOf(monthCode: unknown): number | null {
  const parts = readMonthCode(monthCode);
  if (parts === null || parts.number > 19) {
    return null;
  }
  if (parts.isLeap) {
    return parts.number === 18 ? INTERCALARY_MONTH : null;
  }

  return parts.number === 19 ? MONTHS_IN_YEAR : parts.number;
}

/**
 * Every Baháʼí field of the date `epochDay` names.
 * @throws RangeError outside `BAHAI_FIRST_EPOCH_DAY` to `BAHAI_LAST_EPOCH_DAY`
 */
export function bahaiFieldsAt(epochDay: number): BahaiFields {
  if (
    !(epochDay >= BAHAI_FIRST_EPOCH_DAY && epochDay <= BAHAI_LAST_EPOCH_DAY)
  ) {
    throw new RangeError(`Outside the Baháʼí calendar's range: ${epochDay}`);
  }
  let year = isoFieldsOf(epochDay)[0] - ISO_YEAR_OFFSET;
  if (nawRuzEpochDay(year) > epochDay) {
    year -= 1;
  }
  const offset = epochDay - nawRuzEpochDay(year);
  const extraDays = intercalaryDays(year);
  let month = MONTHS_IN_YEAR;
  let daysBeforeMonth = DAYS_BEFORE_INTERCALARY + extraDays;
  if (offset < daysBeforeMonth) {
    // Offset 342 opens ordinal month 19, whose 5th day would otherwise still divide into it.
    month = floor(offset / DAYS_IN_MONTH) + 1;
    daysBeforeMonth = DAYS_IN_MONTH * (month - 1);
  }

  return {
    year,
    month,
    monthCode: monthCodeOf(month),
    day: offset - daysBeforeMonth + 1,
    dayOfYear: offset + 1,
    daysInMonth: month === INTERCALARY_MONTH ? extraDays : DAYS_IN_MONTH,
    daysInYear: DAYS_OF_COMMON_MONTHS + extraDays,
    inLeapYear: extraDays === 5,
  };
}

/**
 * The Baháʼí calendar for the shared add and until algorithms; every member is O(1) once the
 * starts of the years it touches are known.
 */
export const BAHAI_CALENDAR: ComputedCalendar & {
  fullFieldsAt(epochDay: number): BahaiFields;
} = /* @__PURE__ */ Object.freeze({
  firstEpochDay: BAHAI_FIRST_EPOCH_DAY,
  lastEpochDay: BAHAI_LAST_EPOCH_DAY,
  fullFieldsAt: bahaiFieldsAt,
  fieldsAt(epochDay: number) {
    const { year, month, monthCode, day } = bahaiFieldsAt(epochDay);

    return { year, month, monthCode, day };
  },
  ordinalOfMonthCode(_year: number, monthCode: string) {
    const month = ordinalOf(monthCode);
    if (month === null) {
      throw new RangeError(`Invalid Baháʼí month code: ${monthCode}`);
    }

    return month;
  },
  monthCodeKey,
  daysInMonth: bahaiDaysInMonth,
  regulateDay: /* @__PURE__ */ clampDay(bahaiDaysInMonth),
  epochDayOf: bahaiEpochDayOf,
  balanceMonth: (year: number, month: number) =>
    balanceFixedMonth(MONTHS_IN_YEAR, year, month),
  monthsBetween: (
    year0: number,
    month0: number,
    year1: number,
    month1: number,
  ) => fixedMonthsBetween(MONTHS_IN_YEAR, year0, month0, year1, month1),
});

/**
 * Read an ISO date string (`plainDateOf`) as a Baháʼí date; `null` for anything `plainDateOf`
 * refuses or a date outside 2015-03-21 to 2205-03-20.
 */
export function readBahaiDate(value: unknown): BahaiFields | null {
  const date = plainDateOf(value);
  if (date === null) {
    return null;
  }
  const epochDay = epochDayOfDate(date);

  return epochDay < BAHAI_FIRST_EPOCH_DAY || epochDay > BAHAI_LAST_EPOCH_DAY
    ? null
    : bahaiFieldsAt(epochDay);
}

/**
 * The ISO date of a Baháʼí date given by year, month code and day, or `""` when the year is not a
 * whole number from 172 to 361, the month code is not `M01` to `M18`, `M18L` or `M19`, or the day
 * does not exist.
 */
export function buildBahaiDateFromYear(
  year: unknown,
  monthCode: unknown,
  day: unknown,
): string {
  if (!Number.isInteger(year) || !Number.isInteger(day)) {
    return "";
  }
  const y = year as number;
  const d = day as number;
  const month = ordinalOf(monthCode);
  if (y < FIRST_YEAR || y > LAST_YEAR || month === null) {
    return "";
  }
  if (d < 1 || d > bahaiDaysInMonth(y, month)) {
    return "";
  }

  return isoDateString(bahaiEpochDayOf(y, month, d));
}
