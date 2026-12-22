import { BURMESE_CALENDAR } from "../../../internal/computedCalendar/burmese";
import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { DateDurationUnit, Overflow } from "../../../types";

/**
 * Subtract years, months, weeks and days from an ISO 8601 date, counting them in the Burmese
 * calendar.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Burmese calendar is the unit system the amounts are counted in.
 * - The same as adding the negated amounts, as Temporal's `subtract` is. Intl era/monthCode
 *   order: the years first (keeping the month code), then the months, then the day is regulated
 *   once (`constrain` clamps to the month's last day: 29 or 30), then `7 * weeks + days`.
 * - Months count real months, the intercalary month included: a watat year has 13 of them.
 * - Subtracting years from 1st Waso (`M03L`) to a common year: `constrain` lands on Waso (`M04`),
 *   the same day; `reject` returns `""`.
 * - Subtracting years from Nayon 30 to a year whose Nayon has 29 days: `constrain` gives Nayon 29,
 *   `reject` returns `""`.
 * - The years counted are lunar years (1 Tagu to the end of Tabaung), not the ME year printed from
 *   New Year's Day.
 * - Range: from 1855-04-15 (1217 ME, Tagu 29, the first day this calendar reads) to TC39
 *   `ISODateWithinLimits`; a start or result outside it returns `""`.
 * - Since 1312 ME (1950) the dates are those of the Myanmar Calendar Advisory Board's rule; printed
 *   calendars before 1312 ME can differ.
 * - Cost: O(1) for every unit. Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2026-12-20"
 * @param units the amounts to subtract, such as `{ months: 1 }`
 * @param options how a day or month past the end of the target is handled
 * @returns the ISO 8601 date after the subtraction, or "" on invalid input
 *
 * @example subtractDateInBurmeseCalendar("2027-04-07", { years: 1 }) // "2026-03-18" (1389 M01 1 -> 1388 M01 1)
 * @example subtractDateInBurmeseCalendar("2026-07-15", { months: 1 }) // "2026-06-15" (M04 1 -> M03L 1)
 * @example subtractDateInBurmeseCalendar("2026-06-29", { years: 1 }) // "2025-07-09" (1387 has no M03L: 1387 M04 15, constrained)
 * @example subtractDateInBurmeseCalendar("2026-06-29", { years: 1 }, { overflow: "reject" }) // ""
 * @example subtractDateInBurmeseCalendar("1855-04-15", { days: 1 }) // "" (before the first day)
 * @example subtractDateInBurmeseCalendar("2024-02-30", { days: 1 }) // ""
 */
export function subtractDateInBurmeseCalendar(
  value: string /* ISO 8601 date */,
  units: Partial<Record<DateDurationUnit, number>>,
  options?: {
    /**
     * What to do when the day or intercalary month does not exist in the target. `"constrain"`
     * clamps it; `"reject"` returns `""`.
     *
     * @defaultValue `"constrain"`, Temporal's default.
     */
    overflow?: Overflow;
  },
): string {
  return addComputedDate(BURMESE_CALENDAR, value, units, options, -1);
}
