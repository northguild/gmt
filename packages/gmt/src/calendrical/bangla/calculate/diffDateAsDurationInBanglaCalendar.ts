import { banglaCalendarOf } from "../../../internal/computedCalendar/bangla";
import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { Temporal } from "../../../internal/temporal";
import type { DateDurationUnit } from "../../../types";
import type { BanglaCalendarRule } from "../../../types/bangla-calendar-date";

/**
 * The difference between two ISO 8601 dates as an ISO 8601 duration string, counted in the
 * Bangla calendar of Bangladesh.
 *
 * - Both dates are what `isValidDate` accepts: strict ISO 8601 calendar dates.
 * - `rule` names the rule, `"1988"`, `"1994"` or `"2019"`, as in `convertDateToBanglaCalendar`.
 *   Both dates are read with the same rule; a span that crosses 14 April 1994 or 14 April 2019
 *   is not re-read by the rule of each date. GMT has no default; a missing or unknown value
 *   returns `""`.
 * - This is Bangladesh's calendar. West Bengal's Bengali calendar is astronomical, a different
 *   calculation, so its dates can differ. GMT computes it in the `hindu-solar` module, with the
 *   rule `"bengali"`.
 * - Intl era/monthCode `NonISODateUntil`: whole years, then months, then days, each the largest
 *   count that does not pass `date2`. `unit` is the largest unit used, singular or plural, as in
 *   `diffDateAsDuration`.
 * - No rounding: the result is exact in the largest unit asked for. Equal dates give `"PT0S"`; a
 *   `date2` before `date1` gives a leading `-`.
 * - An invalid date, or a `unit` that is not a date unit, returns `""`.
 * - Cost: O(1) for any span. Never throws.
 *
 * @param date1 ISO 8601 start date
 * @param date2 ISO 8601 end date
 * @param unit the largest unit of the result: `"years"`, `"months"`, `"weeks"` or `"days"`
 * @param rule "1988", "1994" or "2019"
 * @returns the ISO 8601 duration string, or "" on invalid input
 *
 * @example diffDateAsDurationInBanglaCalendar("2019-10-16", "2019-11-15", "months", "2019") // "P30D"
 * @example diffDateAsDurationInBanglaCalendar("2019-10-16", "2019-11-15", "months", "1994") // "P1M"
 * @example diffDateAsDurationInBanglaCalendar("1996-03-14", "2000-03-14", "years", "1994") // "P4Y"
 * @example diffDateAsDurationInBanglaCalendar("2025-03-14", "2024-03-14", "years", "2019") // "-P11M29D"
 * @example diffDateAsDurationInBanglaCalendar("2024-02-30", "2026-12-23", "days", "2019") // ""
 */
export function diffDateAsDurationInBanglaCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
  rule: BanglaCalendarRule,
): string {
  const calendar = banglaCalendarOf(rule);
  return calendar === null
    ? ""
    : diffComputedDate(calendar, date1, date2, unit);
}
