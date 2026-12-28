// fallow-ignore-file code-duplication -- each calendar keeps its own public type and field docs
/** A date's fields in the Tibetan (Phugpa) calendar: lunar months of 29 or 30 days, 12 or 13 a year. */
export interface TibetanCalendarDate {
  /** Gregorian year in which the calendar year starts. */
  year: number;
  /** Place of the month in its year, 1 to 13. From the leap month on, it is one more than the number in `monthCode`. */
  month: number;
  /**
   * `M01` to `M12`; `MnnL` is the leap month after `Mnn`; `M00L` opens the year.
   * Almanacs print it under the name or number of the month after it, so `M05L` is their leap sixth month.
   */
  monthCode: string;
  /** The printed lunar day, 1 to 30. A number can be missing or printed twice, so this is not the count of days into the month; use `dayOfYear` or date arithmetic to count days. */
  day: number;
  /** Which of the two days this is when the number is printed twice, else `null`. */
  repeatedDay: "first" | "second" | null;
  /** Civil days into the year, 1 to 385. */
  dayOfYear: number;
  /** Civil days in the month, 29 or 30. It is not the last printed number. */
  daysInMonth: number;
  /** Civil days in the year: 354, 355, 383, 384 or 385. */
  daysInYear: number;
  /** 12, or 13 in a year with a leap month. */
  monthsInYear: number;
  /** Whether the year has a leap month. */
  inLeapYear: boolean;
  /** The 60-year cycle; cycle 1 began in 1027. */
  rabjung: number;
  /** Place of the year in its cycle, 1 to 60. */
  yearInRabjung: number;
  /** The year count printed on Tibetan calendars: `year` plus 127. */
  royalYear: number;
}
