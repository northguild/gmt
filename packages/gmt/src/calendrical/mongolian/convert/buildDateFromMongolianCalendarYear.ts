import { buildKalacakraDate } from "../../../internal/computedCalendar/kalacakraDates";
import { MONGOLIAN_CALENDAR } from "../../../internal/computedCalendar/mongolian";

/**
 * Build the ISO 8601 date of a Mongolian calendar year, month code and printed day.
 *
 * Temporal has no calendar id for this calendar, so the date comes back as ISO.
 *
 * - `year` is the Gregorian year in which the calendar year starts, as
 *   `convertDateToMongolianCalendar` gives it. `year` and `day` must be integers and `monthCode` a
 *   string; nothing is converted.
 * - `monthCode` `M01` to `M12`, or `MnnL` when the year has that leap month; any other code
 *   returns `""`.
 * - `day` is the printed lunar day, 1 to 30. A number the month skips returns `""`. It never
 *   clamps and never moves to another day.
 * - GMT rule: the two days of a number printed twice are called `"first"` and `"second"`, and
 *   the first is built unless `options.repeatedDay` is `"second"`.
 * - `"second"` for a number printed once returns `""`, as does any value other than `"first"`,
 *   `"second"`, `null` or `undefined`. `null` is accepted so that a converted date's
 *   `repeatedDay` can be passed straight back.
 * - New Year's Day is the first day of the year, whatever its number. When the year starts with a
 *   leap month, that day is in `M00L`; otherwise it is in `M01`. Ask for `M00L` day 1, then
 *   `M00L` day 2, then `M01` day 1, then `M01` day 2, and take the first that is not `""`: day 1
 *   can be skipped, and no month skips both.
 * - The calendar is New Genden (Tögsbuyant), the one used in Mongolia. Inner Mongolia reportedly
 *   uses another, the "yellow system", which seems to be a version of the Chinese calendar (Janson,
 *   section A.11).
 * - The rule is that of Svante Janson, "Tibetan calendar mathematics" (arXiv:1401.6285).
 * - A day runs from dawn to dawn and takes the number of the lunar day current at its dawn, so a
 *   number can be missing or printed on two days. The result is for the civil date whose dawn it
 *   is. A published almanac can differ by one day number when a lunar day ends close to dawn.
 * - A leap month takes the number of the month before it and comes after it: `M05`, then
 *   `M05L`. Almanacs print `M05L` as their leap sixth month.
 * - Evidence: New Years 1989-2026, a few dated days and Janson's calculated tables. No printed
 *   day-by-day almanac was found, so single day numbers are less well tested than New Years.
 * - `year` is the Gregorian year in which the calendar year starts, in all present use. The mean
 *   year is 365.2706 days (Janson section 12), so New Year drifts later by about a day in 35
 *   years; far in the future the two can part, and `year` is then a count.
 * - Range: `1747-02-10` (New Year 1747) to `+275760-09-13`; a date outside it returns `""`.
 * - Never throws. Cost: O(1).
 *
 * @param year Gregorian year in which the calendar year starts
 * @param monthCode "M01" to "M12", or "MnnL" for a leap month
 * @param day printed lunar day, 1 to 30
 * @param options which of two days with the same number is wanted
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromMongolianCalendarYear(2025, "M01", 2) // "2025-03-01" (New Year 2025)
 * @example buildDateFromMongolianCalendarYear(2025, "M01", 1) // "" (1 is skipped)
 * @example buildDateFromMongolianCalendarYear(2024, "M11L", 24) // "2025-01-23"
 * @example buildDateFromMongolianCalendarYear(2024, "M12", 24) // "2025-02-21"
 * @example buildDateFromMongolianCalendarYear(2024, "M12", 24, { repeatedDay: "second" }) // "2025-02-22"
 * @example buildDateFromMongolianCalendarYear(2025, "M00L", 1) // "" (no such leap month)
 * @example buildDateFromMongolianCalendarYear(1746, "M12", 1) // "" (before the range)
 */
export function buildDateFromMongolianCalendarYear(
  year: number,
  monthCode: string,
  day: number,
  options?: {
    /**
     * Which day to build when the number is printed on two days: `"first"` or `"second"`.
     *
     * @defaultValue `"first"`; `null` means the same.
     */
    repeatedDay?: "first" | "second" | null;
  },
): string {
  try {
    return buildKalacakraDate(
      MONGOLIAN_CALENDAR,
      1747,
      year,
      monthCode,
      day,
      options,
    );
  } catch {
    return "";
  }
}
