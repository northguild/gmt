/**
 * The first Gregorian year in which a rule of Bangladesh's Bangla calendar dated official papers.
 *
 * - `"1988"`: months of 31 then 30 days, with the leap day at the end of Choitro in a Bangla year
 *   that divides by 4. It dated Bangla years 1395 to 1400.
 * - `"1994"`: 1 Boishakh is 14 April, with the leap day in Falgun in a Gregorian leap year. It
 *   dated 1401 to 1425.
 * - `"2019"`: six months of 31 days, and Falgun of 29 days, or 30 in a Gregorian leap year. It
 *   dates 1426 on.
 */
export type BanglaCalendarRule = "1988" | "1994" | "2019";

/** A date's fields in Bangladesh's Bangla calendar (12 months from Boishakh, in mid-April). */
export interface BanglaCalendarDate {
  /** Bangla year (Bangabda); 0 and negative years run back from 1. */
  year: number;
  /** Ordinal month, 1 (Boishakh) to 12 (Choitro). */
  month: number;
  /** `"M01"` to `"M12"`. */
  monthCode: string;
  /** Day of the month, from 1. */
  day: number;
  /** Day of the year, 1 to 366. */
  dayOfYear: number;
  /** 29, 30 or 31. */
  daysInMonth: number;
  /** 365 or 366. */
  daysInYear: number;
  /** Always 12. */
  monthsInYear: number;
  /** Whether the year has 366 days. */
  inLeapYear: boolean;
}
