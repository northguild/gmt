import { BAHAI_CALENDAR } from "../../../internal/computedCalendar/bahai";
import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { DateDurationUnit, Overflow } from "../../../types";

/**
 * Add years, months, weeks and days to an ISO 8601 date, counting them in the Baháʼí (Badíʿ)
 * calendar.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Baháʼí calendar is the unit system the amounts are counted in.
 * - Intl era/monthCode order: the years first (keeping the month code), then the months, then the
 *   day is regulated once (`constrain` clamps to the month's last day: 4 or 5 in Ayyám-i-Há;
 *   `reject` returns `""`), then `7 * weeks + days`. A month of 19 days never clamps.
 * - Days and weeks are civil days: 7 days a week, straight through Ayyám-i-Há.
 * - A month is one of the 20 ordinal months, so Ayyám-i-Há (`M18L`) counts as a month: `M18` plus 1
 *   month is `M18L` and plus 2 is `M19`. A year is always 20 months. To reach the next 19-day
 *   month from `M18`, add 2 months there, or build the date from its code with
 *   `buildDateFromBahaiCalendarYear`. Temporal treats every intercalary month this way; the
 *   Kitáb-i-Aqdas says only that these days are not bounded by the limits of the year and its months.
 * - `units` takes the plural keys `years`, `months`, `weeks` and `days`, as `addDate` does.
 *   Whole numbers of one sign only; an unknown or time key returns `""`.
 * - `overflow` must be `"constrain"` or `"reject"`; any other value returns `""`.
 * - Range: 172 to 361 BE, ISO `2015-03-21` to `2205-03-20`; an input date or a result outside it
 *   returns `""`.
 * - Cost: O(1) for any amount. Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2026-12-20"
 * @param units the amounts to add, such as `{ months: 1 }`
 * @param options how a day past the end of the month is handled
 * @returns the ISO 8601 date after the addition, or "" on invalid input
 *
 * @example addDateInBahaiCalendar("2016-02-08", { months: 1 }) // "2016-02-27" (172 M18 2 -> M18L 2, Ayyám-i-Há counts as a month)
 * @example addDateInBahaiCalendar("2016-02-25", { months: 1 }) // "2016-02-29" (M18 19 -> M18L 4, clamped)
 * @example addDateInBahaiCalendar("2016-02-25", { months: 1 }, { overflow: "reject" }) // ""
 * @example addDateInBahaiCalendar("2026-12-20", { years: 1, months: 1, days: 1 }) // "2028-01-09"
 * @example addDateInBahaiCalendar("2205-03-20", { days: 1 }) // "" (after 361 BE)
 * @example addDateInBahaiCalendar("2024-02-30", { days: 1 }) // ""
 */
export function addDateInBahaiCalendar(
  value: string /* ISO 8601 date */,
  units: Partial<Record<DateDurationUnit, number>>,
  options?: {
    /**
     * What to do when the day does not exist in the target month. `"constrain"` clamps it to the
     * month's last day; `"reject"` returns `""`.
     *
     * @defaultValue `"constrain"`, Temporal's default.
     */
    overflow?: Overflow;
  },
): string {
  return addComputedDate(BAHAI_CALENDAR, value, units, options, 1);
}
