import { banglaCalendarOf } from "../../../internal/computedCalendar/bangla";
import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { DateDurationUnit, Overflow } from "../../../types";
import type { BanglaCalendarRule } from "../../../types/bangla-calendar-date";

/**
 * Add years, months, weeks and days to an ISO 8601 date, counting them in the Bangla
 * calendar of Bangladesh.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Bangla calendar is the unit system the amounts are counted in.
 * - `rule` names the rule, `"1988"`, `"1994"` or `"2019"`, as in `convertDateToBanglaCalendar`.
 *   The date and the result are read with it. GMT has no default; a missing or unknown value
 *   returns `""`.
 * - This is Bangladesh's calendar. West Bengal's Bengali calendar is astronomical, a different
 *   calculation, so its dates can differ. GMT computes it in the `hindu-solar` module, with the
 *   rule `"bengali"`.
 * - Intl era/monthCode order: the years first (keeping the month), then the months, then
 *   the day is regulated once (`constrain` clamps to the month's last day; `reject` returns
 *   `""`), then `7 * weeks + days`.
 * - `units` takes the plural keys `years`, `months`, `weeks` and `days`, as `addDate` does.
 *   Whole numbers of one sign only; an unknown or time key returns `""`.
 * - `overflow` must be `"constrain"` or `"reject"`; any other value returns `""`.
 * - Range: TC39 `ISODateWithinLimits`; a result outside it returns `""`.
 * - Cost: O(1) for any amount. Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2024-03-14"
 * @param units the amounts to add, such as `{ months: 1 }`
 * @param rule "1988", "1994" or "2019"
 * @param options how a day past the end of the month is handled
 * @returns the ISO 8601 date after the addition, or "" on invalid input
 *
 * @example addDateInBanglaCalendar("2019-10-16", { months: 1 }, "2019") // "2019-11-15" (31 Ashwin -> 30 Kartik, clamped)
 * @example addDateInBanglaCalendar("2019-10-16", { months: 1 }, "2019", { overflow: "reject" }) // ""
 * @example addDateInBanglaCalendar("2019-10-16", { months: 1 }, "1994") // "2019-11-15" (1 Kartik -> 1 Ogrohayon)
 * @example addDateInBanglaCalendar("2024-04-13", { days: 1 }, "2019") // "2024-04-14" (1 Boishakh 1431)
 * @example addDateInBanglaCalendar("2024-02-30", { days: 1 }, "2019") // ""
 */
export function addDateInBanglaCalendar(
  value: string /* ISO 8601 date */,
  units: Partial<Record<DateDurationUnit, number>>,
  rule: BanglaCalendarRule,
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
  const calendar = banglaCalendarOf(rule);
  return calendar === null
    ? ""
    : addComputedDate(calendar, value, units, options, 1);
}
