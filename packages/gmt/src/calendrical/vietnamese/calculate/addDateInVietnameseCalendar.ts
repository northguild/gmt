import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import { VIETNAMESE_CALENDAR } from "../../../internal/computedCalendar/vietnamese";
import type { DateDurationUnit, Overflow } from "../../../types";

/**
 * Add years, months, weeks and days to an ISO 8601 date, counting them in the Vietnamese lunar
 * calendar.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Vietnamese calendar is the unit system the amounts are counted in.
 * - Intl era/monthCode order: the years first (keeping the month code), then the months, then
 *   the day is regulated once (`constrain` clamps to the month's last day: 29 or 30), then
 *   `7 * weeks + days`.
 * - Months count real months, leap months included: a leap year has 13 of them.
 * - Adding years from a leap month the target year lacks: `constrain` lands on the same-numbered
 *   common month, `reject` returns `""`.
 * - `units` takes the plural keys `years`, `months`, `weeks` and `days`, as `addDate` does.
 *   Whole numbers of one sign only; an unknown or time key returns `""`.
 * - `overflow` must be `"constrain"` or `"reject"`; any other value returns `""`.
 * - Months start at UTC+7. Northern Vietnam has counted this way since 1968 and all of Vietnam
 *   since 1976. Until then Southern Vietnam counted at UTC+8, so four of its months between 1968
 *   and 1975 start a day later, Tết of 1968 and 1969 among them. For those dates use the `chinese`
 *   calendar.
 * - From 1900 to 1967 the year, month and day are those of the Chinese calendar; calendars printed at
 *   the time can differ. Lunar 1967 ends with a 29-day month, so it has 354 days against China's 355.
 * - Range: `1900-01-31` to `2103-02-06`, lunar 1900 to lunar 2102; a start or result
 *   outside it returns `""`.
 * - Cost: years, weeks and days O(1); months O(|months| / 12). Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2026-12-20"
 * @param units the amounts to add, such as `{ months: 1 }`
 * @param options how a day past the end of the month is handled
 * @returns the ISO 8601 date after the addition, or "" on invalid input
 *
 * @example addDateInVietnameseCalendar("1985-03-21", { months: 1 }) // "1985-04-20" (1985 M02L 1 -> M03 1)
 * @example addDateInVietnameseCalendar("1985-03-21", { years: 1 }) // "1986-03-10" (M02L 1 -> 1986 M02 1)
 * @example addDateInVietnameseCalendar("1985-03-21", { years: 1 }, { overflow: "reject" }) // ""
 * @example addDateInVietnameseCalendar("1985-01-21", { months: 13 }) // "1986-02-09"
 * @example addDateInVietnameseCalendar("2026-12-20", { years: 1, months: 2, weeks: 3, days: 4 }) // "2028-03-02"
 * @example addDateInVietnameseCalendar("2103-02-06", { days: 1 }) // "" (after the last day)
 * @example addDateInVietnameseCalendar("2024-02-30", { days: 1 }) // ""
 */
export function addDateInVietnameseCalendar(
  value: string /* ISO 8601 date */,
  units: Partial<Record<DateDurationUnit, number>>,
  options?: {
    /**
     * What to do when the day or leap month does not exist in the target. `"constrain"` clamps it;
     * `"reject"` returns `""`.
     *
     * @defaultValue `"constrain"`, Temporal's default.
     */
    overflow?: Overflow;
  },
): string {
  return addComputedDate(VIETNAMESE_CALENDAR, value, units, options, 1);
}
