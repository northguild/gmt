import type { DateTimeFormatOptions } from "./datetime-format-options";

/** The Revised Julian calendar's eras: Intl era/monthCode Table 2's `gregory` codes. */
export type RevisedJulianCalendarEra = "ce" | "bce";

/** A date's fields in the Revised Julian calendar (Milanković, 1923; proleptic, January 1 years, year 0 = 1 BCE). */
export interface RevisedJulianCalendarDate {
  /** `"bce"` for a year of 0 or less, else `"ce"`. */
  era: RevisedJulianCalendarEra;
  /** The year for `"ce"`; `1 - year` for `"bce"`. */
  eraYear: number;
  /** Arithmetic year: 0 is 1 BCE, -1 is 2 BCE. */
  year: number;
  /** Ordinal month, 1 to 12. */
  month: number;
  /** `"M01"` to `"M12"`. */
  monthCode: string;
  /** Day of the month, from 1. */
  day: number;
  /** Day of the year, 1 to 366. */
  dayOfYear: number;
  /** Days in this date's month. */
  daysInMonth: number;
  /** 365 or 366. */
  daysInYear: number;
  /** Always 12. */
  monthsInYear: number;
  /** Whether the year has 366 days. */
  inLeapYear: boolean;
}

/**
 * The options `formatDateInRevisedJulianCalendar` takes: the date fields and styles of
 * `Intl.DateTimeFormatOptions`. The calendar, the zone and every time field are set by GMT or
 * left out.
 */
export type RevisedJulianCalendarFormatOptions = Pick<
  DateTimeFormatOptions,
  | "dateStyle"
  | "weekday"
  | "era"
  | "year"
  | "month"
  | "day"
  | "numberingSystem"
  | "localeMatcher"
  | "formatMatcher"
>;
