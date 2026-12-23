/**
 * Which month of the winter of 2033-34 is the leap month. The calendar's rule cannot name the
 * months from 2033-08-25 to 2034-03-19, and the National Astronomical Observatory of Japan (NAOJ)
 * gives three ways to name them and chooses none. The Japan Association for Calendars and Culture
 * Promotion, a private body, recommends leap month 11.
 *
 * - `"leap-month-11"`: the leap month is `M11L`, from 2033-12-22.
 * - `"leap-month-7"`: the leap month is `M07L`, from 2033-08-25.
 * - `"leap-month-1"`: the leap month is `M01L` of lunar 2034, from 2034-02-19.
 */
export type JapaneseLunisolarResolution =
  | "leap-month-11"
  | "leap-month-7"
  | "leap-month-1";

/** A date's fields in the Japanese lunisolar calendar (months of 29 or 30 days, 12 or 13 a year, leap months). */
export interface JapaneseLunisolarCalendarDate {
  /** Related ISO year: the ISO year in which the lunar year begins. There is no era. */
  year: number;
  /** Place of the month in its year, 1 to 13. After a leap month it is one more than the number in `monthCode`. */
  month: number;
  /** `M01` to `M12`, or `M01L` to `M12L` for a leap month, which follows the month it repeats. */
  monthCode: string;
  /** Day of the month, from 1. */
  day: number;
  /** Day of the year, from 1. */
  dayOfYear: number;
  /** 29 or 30. */
  daysInMonth: number;
  /** 353 to 355, or 383 to 385 in a leap year. */
  daysInYear: number;
  /** 12, or 13 in a leap year. */
  monthsInYear: number;
  /** Whether the year has a leap month. */
  inLeapYear: boolean;
}
