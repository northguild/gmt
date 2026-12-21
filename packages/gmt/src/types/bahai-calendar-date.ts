/** A date's fields in the Baháʼí (Badíʿ) calendar, 172 to 361 BE. */
export interface BahaiCalendarDate {
  /** Badíʿ year (BE), 172 to 361. */
  year: number;
  /**
   * Ordinal month, 1 to 20. Ordinal 19 is Ayyám-i-Há and ordinal 20 is ʿAláʾ, the nineteenth named
   * month, so `monthCode` carries the number people use: `"M19"` is ordinal 20.
   */
  month: number;
  /** `"M01"` to `"M18"`, `"M18L"` for Ayyám-i-Há, `"M19"` for ʿAláʾ. */
  monthCode: string;
  /** Day of the month, from 1. */
  day: number;
  /** Day of the year, 1 to 365 or 366. */
  dayOfYear: number;
  /** 19, except in `"M18L"` (Ayyám-i-Há), which has 4 or 5. */
  daysInMonth: number;
  /** 365 or 366. */
  daysInYear: number;
  /** True when Ayyám-i-Há has 5 days. */
  inLeapYear: boolean;
}
