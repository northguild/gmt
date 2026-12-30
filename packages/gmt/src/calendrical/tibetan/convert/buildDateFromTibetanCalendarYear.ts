import { buildKalacakraDate } from "../../../internal/computedCalendar/kalacakraDates";
import { TIBETAN_CALENDAR } from "../../../internal/computedCalendar/tibetan";

/**
 * Build the ISO 8601 date of a Tibetan calendar year, month code and printed day.
 *
 * Temporal has no calendar id for this calendar, so the date comes back as ISO.
 *
 * - `year` is the Gregorian year in which the calendar year starts, as
 *   `convertDateToTibetanCalendar` gives it. `year` and `day` must be integers and `monthCode` a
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
 * - The calendar is the Phugpa form, the most common of the versions in use inside and outside
 *   Tibet (Janson, section 1). The Men-Tsee-Khang almanacs follow it. Tsurphu, Bhutanese and the
 *   other Tibetan calendars are different, and GMT does not compute them.
 * - The rule is that of Svante Janson, "Tibetan calendar mathematics" (arXiv:1401.6285).
 * - A day runs from dawn to dawn and takes the number of the lunar day current at its dawn, so a
 *   number can be missing or printed on two days. The result is for the civil date whose dawn it
 *   is. A published almanac can differ by one day number when a lunar day ends close to dawn.
 * - A leap month takes the number of the month before it and comes after it: `M05`, then
 *   `M05L`. Almanacs print `M05L` as their leap sixth month.
 * - Evidence: the rule matches a page of a printed 2003 almanac and 1,823 of 1,826 days of a
 *   published calendar for 2022-2026. No printed almanac from before 2003 was checked; earlier
 *   dates rest on the rule and on the starting values of texts from 1681, 1687 and 1927.
 * - `year` is the Gregorian year in which the calendar year starts, in all present use. The mean
 *   year is 365.2706 days (Janson section 12), so New Year drifts later by about a day in 35
 *   years; far in the future the two can part, and `year` is then a count.
 * - Range: `1447-01-26` (New Year 1447) to `+275760-09-13`; a date outside it returns `""`.
 * - Never throws. Cost: O(1).
 *
 * @param year Gregorian year in which the calendar year starts
 * @param monthCode "M01" to "M12", or "MnnL" for a leap month
 * @param day printed lunar day, 1 to 30
 * @param options which of two days with the same number is wanted
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromTibetanCalendarYear(2025, "M01", 1) // "2025-02-28"
 * @example buildDateFromTibetanCalendarYear(2025, "M09", 30) // "2025-11-19"
 * @example buildDateFromTibetanCalendarYear(2025, "M09", 30, { repeatedDay: "second" }) // "2025-11-20"
 * @example buildDateFromTibetanCalendarYear(2000, "M00L", 1) // "2000-02-06"
 * @example buildDateFromTibetanCalendarYear(2025, "M09", 20) // "" (20 is skipped)
 * @example buildDateFromTibetanCalendarYear(2025, "M09", 19, { repeatedDay: "second" }) // "" (19 is not repeated)
 * @example buildDateFromTibetanCalendarYear(2025, "M00L", 1) // "" (no such leap month)
 * @example buildDateFromTibetanCalendarYear(1446, "M12", 1) // "" (before the range)
 */
export function buildDateFromTibetanCalendarYear(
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
      TIBETAN_CALENDAR,
      1447,
      year,
      monthCode,
      day,
      options,
    );
  } catch {
    return "";
  }
}
