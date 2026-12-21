/** A date's fields in the Vietnamese lunar calendar (months of 29 or 30 days, 12 or 13 a year, leap months). */
export interface VietnameseCalendarDate {
  /** Related ISO year: the ISO year in which the lunar year begins. Year 0 exists. There is no era. */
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
