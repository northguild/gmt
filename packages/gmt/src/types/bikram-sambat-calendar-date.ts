/**
 * A date of the Bikram Sambat (Vikram Samvat) solar calendar of Nepal. It is not the lunar Vikram
 * reckoning of the Hindu lunisolar calendar, whose year starts on another day.
 */
export interface BikramSambatCalendarDate {
  /** BS year, 2000 to 2179. */
  year: number;
  /** 1 (Vaishakh) to 12 (Chaitra). */
  month: number;
  /** `"M01"` to `"M12"`. */
  monthCode: string;
  /** Day of the month, 1 to 32. */
  day: number;
  /** Day of the year, 1 to 366. */
  dayOfYear: number;
  /** 29 to 32. */
  daysInMonth: number;
  /** 365 or 366. */
  daysInYear: number;
  /** Always 12. */
  monthsInYear: number;
  /** Whether the year has 366 days. Nepal names no leap year. */
  inLeapYear: boolean;
}
