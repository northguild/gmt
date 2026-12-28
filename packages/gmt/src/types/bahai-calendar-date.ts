/** A date's fields in the Baháʼí (Badíʿ) calendar, 172 to 361 BE. */
export interface BahaiCalendarDate {
  /** Badíʿ year (BE), 172 to 361. */
  year: number;
  /**
   * Ordinal month, 1 to 20, the number in `monthCode`. Ordinal 19 is Ayyám-i-Há and ordinal 20 is
   * ʿAláʾ.
   */
  month: number;
  /**
   * `"M01"` to `"M20"`. Ayyám-i-Há occurs every year, so it has a plain code, `M19`. The community
   * counts ʿAláʾ as the 19th month; its code here is `M20`, because Ayyám-i-Há has a code of its
   * own.
   */
  monthCode: string;
  /** Day of the month, from 1. */
  day: number;
  /** Day of the year, 1 to 365 or 366. */
  dayOfYear: number;
  /** 19, except in `"M19"` (Ayyám-i-Há), which has 4 or 5. */
  daysInMonth: number;
  /** 365 or 366. */
  daysInYear: number;
  /** Always 20, with Ayyám-i-Há. */
  monthsInYear: number;
  /** True when Ayyám-i-Há has 5 days. */
  inLeapYear: boolean;
}
