import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import { zoroastrianCalendarOf } from "../../../internal/computedCalendar/zoroastrian";
import type { DateDurationUnit, Overflow } from "../../../types";
import type { ZoroastrianCalendarVariant } from "../../../types/zoroastrian-calendar-date";

/**
 * Subtract years, months, weeks and days from an ISO 8601 date, counting them in a Zoroastrian
 * calendar.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Zoroastrian calendar is the unit system the amounts are counted in.
 * - `variant` names the calendar, `"shahenshahi"`, `"kadmi"` or `"fasli"`, as in
 *   `convertDateToZoroastrianCalendar`.
 *   The date and the result are read with it. GMT has no default; a missing or unknown value
 *   returns `""`.
 * - `"fasli"` is the Fasli calendar of the Zoroastrians, not the Indian land-revenue "Fasli year".
 *   Its leap day is `M13` day 6, on 20 March.
 * - A month is one of the 13 parts of a year. One month before a date of `M01` is in `M13` of the
 *   year before, where a day past the last one (the 5th, or the 6th in a Fasli leap year) clamps
 *   or, with `"reject"`, returns `""`. 12 months before `M13` is `M01` of the same year, so for the
 *   same date a year earlier pass `{ years: 1 }`.
 * - Intl era/monthCode order: the years first (keeping the month), then the months, then
 *   the day is regulated once (`constrain` clamps to the month's last day; `reject` returns
 *   `""`), then `7 * weeks + days`.
 * - `units` takes the plural keys `years`, `months`, `weeks` and `days`, as `subtractDate` does.
 *   Whole numbers of one sign only; an unknown or time key returns `""`.
 * - `overflow` must be `"constrain"` or `"reject"`; any other value returns `""`.
 * - Range: TC39 `ISODateWithinLimits`; a result outside it returns `""`.
 * - Cost: O(1) for any amount. Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2026-08-15"
 * @param units the amounts to subtract, such as `{ months: 1 }`
 * @param variant "shahenshahi", "kadmi" or "fasli"
 * @param options how a day past the end of the month is handled
 * @returns the ISO 8601 date after the subtraction, or "" on invalid input
 *
 * @example subtractDateInZoroastrianCalendar("2027-08-15", { months: 13 }, "shahenshahi") // "2026-08-15" (1 M01 of the year before)
 * @example subtractDateInZoroastrianCalendar("2027-08-15", { years: 1 }, "shahenshahi") // "2026-08-15"
 * @example subtractDateInZoroastrianCalendar("2024-03-20", { years: 1 }, "fasli") // "2023-03-20" (the leap day, clamped to 5 M13)
 * @example subtractDateInZoroastrianCalendar("2024-03-20", { years: 1 }, "fasli", { overflow: "reject" }) // ""
 * @example subtractDateInZoroastrianCalendar("2024-03-21", { days: 1 }, "fasli") // "2024-03-20" (6 M13)
 * @example subtractDateInZoroastrianCalendar("2024-02-30", { days: 1 }, "fasli") // ""
 */
export function subtractDateInZoroastrianCalendar(
  value: string /* ISO 8601 date */,
  units: Partial<Record<DateDurationUnit, number>>,
  variant: ZoroastrianCalendarVariant,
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
  const calendar = zoroastrianCalendarOf(variant);
  return calendar === null
    ? ""
    : addComputedDate(calendar, value, units, options, -1);
}
