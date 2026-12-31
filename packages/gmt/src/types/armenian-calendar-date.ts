/** A date's fields in the Armenian calendar (12 months of 30 days, then 5 days; year 1 began 552 CE). */
export interface ArmenianCalendarDate {
  /** Arithmetic year: 1 began on ISO 0552-07-13; 0 and negative years run back from it. */
  year: number;
  /** Ordinal month, 1 to 13; 13 is the 5 days that close the year. */
  month: number;
  /** `"M01"` to `"M13"`. */
  monthCode: string;
  /** Day of the month, from 1. */
  day: number;
  /** Day of the year, 1 to 365. */
  dayOfYear: number;
  /** 30 for months 1 to 12, 5 for month 13. */
  daysInMonth: number;
  /** Always 365: the calendar has no leap year. */
  daysInYear: number;
  /** Always 13; the last has 5 days. */
  monthsInYear: number;
  /** Always false. */
  inLeapYear: boolean;
}
