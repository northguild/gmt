import { BIKRAM_SAMBAT } from "../../../internal/computedCalendar/bikramSambat";
import { buildSolarDate } from "../../../internal/computedCalendar/solarMonths";

/**
 * Build an ISO 8601 date from a year, month code and day of the Bikram Sambat (Vikram Samvat)
 * solar calendar of Nepal. {@link convertDateToBikramSambatCalendar} states what is confirmed and
 * what is predicted: every date after 2027-04-13 is a prediction, and GMT found no official text
 * stating the rule.
 *
 * - `year` runs from 2000 to 2179, `monthCode` from `"M01"` (Vaishakh) to `"M12"` (Chaitra), and
 *   `day` from 1 to the month's length, which is 29 to 32.
 * - A day the month does not have is rejected, never clamped.
 * - Costs O(1). Never throws.
 *
 * @param year BS year
 * @param monthCode month code, `"M01"` to `"M12"`
 * @param day day of the month
 * @returns the ISO date, or `""` when there is no such date
 *
 * @example buildDateFromBikramSambatCalendarYear(2083, "M03", 32) // "2026-07-16"
 * @example buildDateFromBikramSambatCalendarYear(2083, "M04", 32) // "" (Shrawan 2083 has 31 days)
 * @example buildDateFromBikramSambatCalendarYear(2180, "M01", 1) // "" (past the range)
 */
export function buildDateFromBikramSambatCalendarYear(
  year: number,
  monthCode: string,
  day: number,
): string {
  try {
    return buildSolarDate(BIKRAM_SAMBAT, year, monthCode, day);
  } catch {
    return "";
  }
}
