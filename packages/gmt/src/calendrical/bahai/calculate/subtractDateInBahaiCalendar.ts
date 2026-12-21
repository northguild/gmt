import { BAHAI_CALENDAR } from "../../../internal/computedCalendar/bahai";
import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { DateDurationUnit, Overflow } from "../../../types";

/**
 * Subtract years, months, weeks and days from an ISO 8601 date, counting them in the Baháʼí (Badíʿ)
 * calendar.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Baháʼí calendar is the unit system the amounts are counted in.
 * - The same as adding the negated amounts, as Temporal's `subtract` is.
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
 * @param units the amounts to subtract, such as `{ months: 1 }`
 * @param options how a day past the end of the month is handled
 * @returns the ISO 8601 date after the subtraction, or "" on invalid input
 *
 * @example subtractDateInBahaiCalendar("2016-02-29", { months: 1 }) // "2016-02-10" (172 M18L 4 -> M18 4)
 * @example subtractDateInBahaiCalendar("2018-03-01", { years: 1 }) // "2017-02-28" (174 M18L 5 -> 173 M18L 4, clamped)
 * @example subtractDateInBahaiCalendar("2018-03-01", { years: 1 }, { overflow: "reject" }) // ""
 * @example subtractDateInBahaiCalendar("2015-03-21", { days: 1 }) // "" (before 172 BE)
 * @example subtractDateInBahaiCalendar("2024-02-30", { days: 1 }) // ""
 */
export function subtractDateInBahaiCalendar(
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
  return addComputedDate(BAHAI_CALENDAR, value, units, options, -1);
}
