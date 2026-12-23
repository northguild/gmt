/*
 * The year rule the Thai, Lao and Khmer lunar calendars share, in closed form. A year has 12 months
 * that alternate 29 and 30 days, 354 days in all. A leap-day year gives month 7 a 30th day (355). A
 * leap-month year adds a 30-day month before month 8 (384): the first month 8 is `M07L` and the
 * second `M08`. No year has both; the day then moves to the next year.
 *
 * Lunar year `k` is the one that contains solar New Year of the CE year `k`. Solar New Year, the
 * avoman and the running tithi follow from `k` alone: Gislén and Eade, "The Calendars of Southeast
 * Asia. 2", Journal of Astronomical History and Heritage 22(3), 2019, equations 4 to 6, 8 and 9.
 *
 * The leap month is due when the tithi at solar New Year is 25 to 29 or 0 to 5. Eade, "Rules for
 * Interpolation in the Thai Calendar", Journal of the Siam Society 88, 2000, gives 25 to 29 and 1
 * to 5; Dupertuis, "Le calcul du calendrier laotien", Péninsule 2(3), 1981, p. 41, and Tum, "Khmer
 * Chhankitek Calendar", include 0. A 24 followed by a 6 also counts (2012, 2031). A 25 followed by
 * a 5 does not, so the second year takes the month (3026, 3027).
 *
 * The leap day is due when the avoman is below 137, or below 126 in a 366-day solar year. Eade 2000
 * and Gislén and Eade 2019 print "or less"; Dupertuis (pp. 32-33 and 43) gives "below". The
 * published 2014 Thai list decides: the avoman is exactly 137 that year, and the year is common.
 *
 * No constant below states either rule. The counts of days and tithis give both, so no rule here
 * walks from year to year.
 */
import type { ComputedCalendar } from "./contract";
import { moonDayOf, moonMonthsCalendar, type MoonPhase } from "./moonMonths";
import { MAX_EPOCH_DAY } from "../epochDay";
import { fieldsInYears, type LunisolarFields } from "../lunisolar/fields";
import type { LunisolarYear, LunisolarYearSource } from "../lunisolar/yearData";

/** Every field of a date of one of the three calendars. */
export interface SuriyayatraFields extends LunisolarFields {
  /** Day of the lunar year, from 1. */
  dayOfYear: number;
  /** Days 1 to 14 wax, 15 is the full moon, the month's last day is the new moon, the rest wane. */
  moonPhase: MoonPhase;
  /** The day within the waxing or waning fortnight: 1 to 15. */
  fortnightDay: number;
  /** The Buddhist year printed on the day, which each country changes on its own day. */
  buddhistYear: number;
}

export interface SuriyayatraCalendar extends ComputedCalendar {
  /** @throws RangeError before `firstEpochDay` or after `MAX_EPOCH_DAY` */
  fieldsAt(epochDay: number): SuriyayatraFields;
}

/** The values of `k` read: below every first day, and past the lunar year of +275760-09-13. */
const FIRST_K = 1900;
const LAST_K = 276_000;

// The solar year is 292207/800 days, counted from the era of 638 CE, where 373/800 of a day had
// run (Gislén and Eade 2019, eq. 4).
const SOLAR_YEAR_IN_800THS = 292_207;
const ERA_K = 638;
const ERA_REMAINDER = 373;
// 703 tithis pass in 692 days; 650/692 had run at the era (Gislén and Eade 2019, eqs. 5, 8 and 9).
const AVOMAN_PARTS = 692;
const AVOMAN_PER_DAY = 11;
const AVOMAN_AT_ERA = 650;
const MONTH_TITHIS = 30;
/** Where a month starts in the running tithi. */
const MONTH_TITHI_OFFSET = 6;
/** The day count of epoch day 0, 1970-01-01. */
const DAY_COUNT_OF_EPOCH_DAY_0 = 486_421;
/** Days from the start of the month that holds solar New Year back to the start of month 1. */
const DAYS_BEFORE_NEW_YEAR_MONTH = 123;
// Added to an epoch day, gives a year that is never before the date's and at most one after it.
// 486572 would be too low: its guess falls a year short on the first day of some years, such as 1937.
const YEAR_GUESS_OFFSET = 486_574;
/** Mean solar year over mean month (30 tithis). */
const MEAN_MONTHS_IN_YEAR =
  SOLAR_YEAR_IN_800THS / 800 / ((MONTH_TITHIS * AVOMAN_PARTS) / 703);

// Month lengths, bit per ordinal month as `LunisolarYear` keeps them: 30 days when set.
const COMMON_MONTHS = 0b1010_1010_1010;
const LEAP_DAY_MONTHS = 0b1010_1110_1010;
const LEAP_MONTH_MONTHS = 0b1_0101_1010_1010;
/** The leap month, the first month 8, is the 8th ordinal month. */
const LEAP_MONTH_ORDINAL = 8;

/** The day count of solar New Year of `k`, its quotient of tithis, and the running tithi. */
function newYearCount(k: number): { h: number; q: number; tithi: number } {
  const h =
    Math.floor((SOLAR_YEAR_IN_800THS * (k - ERA_K) + ERA_REMAINDER) / 800) + 1;
  // The avoman is the remainder of this division.
  const q = Math.floor((AVOMAN_PER_DAY * h + AVOMAN_AT_ERA) / AVOMAN_PARTS);

  return { h, q, tithi: q + h };
}

/** The running lunar month of a running tithi. */
function monthCount(tithi: number): number {
  return Math.floor((tithi - MONTH_TITHI_OFFSET) / MONTH_TITHIS);
}

/** Whether year `k` is due both a leap month and a leap day, so the day moves to `k + 1`. */
function dueBoth(k: number): boolean {
  const year = newYearCount(k);
  const next = newYearCount(k + 1);

  return (
    monthCount(next.tithi) - monthCount(year.tithi) === 13 &&
    next.q - year.q === 5
  );
}

/** The epoch day of the first day of lunar year `k` by the rule. */
function ruleNewYear(k: number): number {
  const { h, tithi } = newYearCount(k);

  return (
    h -
    DAY_COUNT_OF_EPOCH_DAY_0 -
    ((tithi - MONTH_TITHI_OFFSET) % MONTH_TITHIS) -
    DAYS_BEFORE_NEW_YEAR_MONTH -
    (dueBoth(k - 1) ? 1 : 0)
  );
}

/** @throws RangeError unless `k` is an integer from 1900 to 276000 */
function assertReadable(k: number): void {
  if (!Number.isInteger(k) || k < FIRST_K || k > LAST_K) {
    throw new RangeError("year outside the calendar's range");
  }
}

/**
 * The epoch day of solar New Year's Day of the CE year `k`. It is in April for years near the
 * present; the solar year of the rule is 365.25875 days, so it later leaves April.
 */
export function suriyayatraSolarNewYear(k: number): number {
  return newYearCount(k).h - DAY_COUNT_OF_EPOCH_DAY_0;
}

/**
 * The year data of lunar year `k`: its first day, month lengths and leap month. A year in
 * `publishedStarts` starts one day before the rule, so the year before it is a day shorter. O(1).
 *
 * The returned source throws `RangeError` for a `k` that is not an integer from 1900 to 276000.
 */
export function suriyayatraYearOf(
  publishedStarts?: ReadonlySet<number>,
): LunisolarYearSource {
  const newYear = (k: number): number =>
    ruleNewYear(k) - (publishedStarts?.has(k) ? 1 : 0);

  return (k): LunisolarYear => {
    assertReadable(k);
    const newYearEpochDays = newYear(k);
    // The length says which year it is, so the leap rule is stated once, in the month count.
    switch (newYear(k + 1) - newYearEpochDays) {
      case 354:
        return { newYearEpochDays, monthLengths: COMMON_MONTHS, leapMonth: 0 };
      case 355:
        return {
          newYearEpochDays,
          monthLengths: LEAP_DAY_MONTHS,
          leapMonth: 0,
        };
      case 384:
        return {
          newYearEpochDays,
          monthLengths: LEAP_MONTH_MONTHS,
          leapMonth: LEAP_MONTH_ORDINAL,
        };
      default:
        throw new RangeError("year length does not fit the calendar's rule");
    }
  };
}

/** One country's calendar. */
export interface SuriyayatraCountry {
  /** `year` minus `k`. */
  offset: number;
  /** The first day the calendar reads. */
  firstEpochDay: number;
  /** The values of `k` whose published first day is one day before the rule. */
  publishedStarts?: ReadonlySet<number>;
  /** The Buddhist year printed on `epochDay`. */
  buddhistYearOf: (epochDay: number, fields: LunisolarFields) => number;
}

/** The year data of one country's lunar years, by the country's own year number. */
function countryYearOf(country: SuriyayatraCountry): LunisolarYearSource {
  const yearOfK = suriyayatraYearOf(country.publishedStarts);

  return (year) => yearOfK(year - country.offset);
}

/**
 * The reader of one country's calendar. It is apart from `suriyayatraCalendar`, so a bundler can
 * drop the add and until code from a function that only reads. O(1).
 *
 * The returned reader throws `RangeError` before `firstEpochDay` or after `MAX_EPOCH_DAY`.
 */
export function suriyayatraFieldsAt(
  country: SuriyayatraCountry,
): (epochDay: number) => SuriyayatraFields {
  const { offset, firstEpochDay, buddhistYearOf } = country;
  const yearOf = countryYearOf(country);

  return (epochDay) => {
    if (!(epochDay >= firstEpochDay && epochDay <= MAX_EPOCH_DAY)) {
      throw new RangeError("date outside the calendar's range");
    }
    const guess =
      ERA_K +
      Math.floor(
        ((epochDay + YEAR_GUESS_OFFSET) * 800) / SOLAR_YEAR_IN_800THS,
      ) +
      offset;
    const fields = fieldsInYears(epochDay, guess, yearOf);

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
      ...moonDayOf(fields.day, fields.daysInMonth),
      buddhistYear: buddhistYearOf(epochDay, fields),
    };
  };
}

/** The calendar of one country, for the shared add and until algorithms. */
export function suriyayatraCalendar(
  country: SuriyayatraCountry,
): SuriyayatraCalendar {
  const { offset, firstEpochDay } = country;
  const yearOf = countryYearOf(country);
  const fieldsAt = suriyayatraFieldsAt(country);

  // Exact: the running month count at solar New Year steps by each year's number of months.
  const monthsTo = (year: number): number => {
    const k = year - offset;
    assertReadable(k);
    return monthCount(newYearCount(k).tithi);
  };

  return {
    ...moonMonthsCalendar({
      yearOf,
      leapCode: "M07L",
      leapMonth: LEAP_MONTH_ORDINAL,
      firstEpochDay,
      fieldsAt,
      monthsFromYear: (year0, year1) => monthsTo(year1) - monthsTo(year0),
      meanMonthsInYear: MEAN_MONTHS_IN_YEAR,
    }),
    fieldsAt,
  };
}
