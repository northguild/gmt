/** A date in the Nanakshahi calendar of 2003, also called Mool Nanakshahi. */
export interface NanakshahiCalendarDate {
  /** Nanakshahi year; year 1 starts on 1469-03-14, and 0 and negative years run back from it. */
  year: number;
  /** Ordinal month, 1 (Chet) to 12 (Phagun). */
  month: number;
  /** `"M01"` to `"M12"`. */
  monthCode: string;
  /** Day of the month, from 1. */
  day: number;
  /** Day of the year, 1 to 366. */
  dayOfYear: number;
  /** 30 or 31. */
  daysInMonth: number;
  /** 365 or 366. */
  daysInYear: number;
  /** Always 12. */
  monthsInYear: number;
  /** Whether the year has 366 days. */
  inLeapYear: boolean;
}
