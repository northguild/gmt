/**
 * One of the three calendars Zoroastrian communities use, in alphabetical order. None is the default.
 *
 * - `"fasli"`: the new year fixed on 21 March, with a leap day on 20 March of a Gregorian leap
 *   year. It is tied to the seasons, was introduced in Bombay in 1906 and spread in Iran after
 *   1930. Not the Indian land-revenue "Fasli year", which runs from 1 July to 30 June.
 * - `"kadmi"`: 365 days in every year, year 1 from 16 June 632 Julian. Some Parsis have kept it
 *   since the 1740s, and some in Yazd keep it.
 * - `"shahenshahi"`: 365 days in every year, 30 days behind Kadmi. Many Parsis keep it.
 */
export type ZoroastrianCalendarVariant = "fasli" | "kadmi" | "shahenshahi";

/** A date's fields in a Zoroastrian calendar (12 months of 30 days, then the Gatha days). */
export interface ZoroastrianCalendarDate {
  /** Years from Yazdegerd III; 0 and negative years run back from 1. */
  year: number;
  /** Ordinal month, 1 (Farvardin) to 12 (Aspandard), and 13 for the Gatha days. */
  month: number;
  /** `"M01"` to `"M13"`. */
  monthCode: string;
  /** Day of the month, from 1. */
  day: number;
  /** Day of the year, 1 to 366. */
  dayOfYear: number;
  /** 30, or for `M13` 5 (6 in a Fasli leap year). */
  daysInMonth: number;
  /** 365 or 366. */
  daysInYear: number;
  /** Always 13, with the Gatha days. */
  monthsInYear: number;
  /** Whether the year has 366 days. */
  inLeapYear: boolean;
}
