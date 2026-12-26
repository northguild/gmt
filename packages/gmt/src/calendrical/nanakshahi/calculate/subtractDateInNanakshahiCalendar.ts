import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import { NANAKSHAHI_CALENDAR } from "../../../internal/computedCalendar/nanakshahi";
import type { DateDurationUnit, Overflow } from "../../../types";

/**
 * Subtract years, months, weeks and days from an ISO 8601 date, counting them in the Nanakshahi
 * calendar of 2003, also called Mool Nanakshahi.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Nanakshahi calendar is the unit system the amounts are counted in.
 * - The same as adding the negated amounts, as Temporal's `subtract` is.
 * - Intl era/monthCode `NonISODateAdd` order: the years first (keeping the month), then the
 *   months, then the day is regulated once, then `7 * weeks + days`.
 * - `overflow: "constrain"`, the default, moves a day the month does not have to the month's last
 *   day. `"reject"` returns `""`. Any other value returns `""`.
 * - `units` takes the plural keys `years`, `months`, `weeks` and `days`, as `subtractDate` does.
 *   Whole numbers of one sign only; an unknown or time key returns `""`.
 * - The calendar has been in official use since 2003. Some bodies replaced it in 2010 and others
 *   still keep it. Dates before 2003 are computed by the same rule. They do not match dates in
 *   historical Sikh documents, which use the Bikrami calendar.
 * - Another calendar has been published under this name since 2010. Its months start on other
 *   days, and GMT does not compute it.
 * - Range: TC39 `ISODateWithinLimits`; a result outside it returns `""`.
 * - Cost: O(1) for any amount. Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2026-12-26"
 * @param units the amounts to subtract, such as `{ months: 1 }`
 * @param options how a day past the end of the month is handled
 * @returns the ISO 8601 date after the subtraction, or "" on invalid input
 *
 * @example subtractDateInNanakshahiCalendar("2003-04-13", { months: 1 }) // "2003-03-13" (535 M01 31 -> 534 M12 30, clamped)
 * @example subtractDateInNanakshahiCalendar("2003-04-13", { months: 1 }, { overflow: "reject" }) // ""
 * @example subtractDateInNanakshahiCalendar("2004-02-29", { years: 1 }) // "2003-03-01" (18 Phagun again)
 * @example subtractDateInNanakshahiCalendar("2003-03-14", { weeks: 2 }) // "2003-02-28"
 * @example subtractDateInNanakshahiCalendar("2024-02-30", { days: 1 }) // ""
 */
export function subtractDateInNanakshahiCalendar(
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
  return addComputedDate(NANAKSHAHI_CALENDAR, value, units, options, -1);
}
