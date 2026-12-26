import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import { HINDU_LUNISOLAR_CALENDAR } from "../../../internal/computedCalendar/hinduLunisolar";
import type { Temporal } from "../../../internal/temporal";
import type { DateDurationUnit } from "../../../types";

/**
 * The difference between two ISO 8601 dates as an ISO 8601 duration string, counted in the Hindu
 * lunisolar calendar.
 *
 * - Both dates are what `isValidDate` accepts: strict ISO 8601 calendar dates.
 * - No reckoning is passed: every reckoning labels the same days, so the result is the same under
 *   each.
 * - Intl era/monthCode `NonISODateUntil`: whole years, then months, then days, each the largest
 *   count that does not pass `date2`. `unit` is the largest unit used, singular or plural, as in
 *   `diffDateAsDuration`.
 * - Months are counted as new-moon months, the adhika month included; there an adhika month comes
 *   just before the month of its number.
 * - Years and months compare tithis before any day is moved, so a difference can be days where
 *   adding one month lands on `date2`, as January 31 to February 29 is `P29D` in Temporal.
 * - No rounding: the result is exact in the largest unit asked for. Equal dates give `"PT0S"`; a
 *   `date2` before `date1` gives a leading `-`.
 * - Months and tithis are those of `convertDateToHinduLunisolarCalendar`: the rule of the Report
 *   of the Calendar Reform Committee (1955), for its Central Station. A regional almanac with its
 *   own sunrise can differ by one tithi.
 * - Range: `1983-04-14` to `2123-03-27`; an invalid date, a date outside the range or a `unit`
 *   that is not a date unit returns `""`.
 * - Cost: O(1) for every unit. Never throws.
 *
 * @param date1 ISO 8601 start date
 * @param date2 ISO 8601 end date
 * @param unit the largest unit of the result: `"years"`, `"months"`, `"weeks"` or `"days"`
 * @returns the ISO 8601 duration string, or "" on invalid input
 *
 * @example diffDateAsDurationInHinduLunisolarCalendar("2025-10-22", "2026-11-10", "years") // "P1Y"
 * @example diffDateAsDurationInHinduLunisolarCalendar("2025-10-22", "2026-11-10", "months") // "P13M"
 * @example diffDateAsDurationInHinduLunisolarCalendar("2026-05-02", "2026-06-01", "years") // "P1M"
 * @example diffDateAsDurationInHinduLunisolarCalendar("2026-03-20", "2027-04-07", "years") // "P12M28D"
 * @example diffDateAsDurationInHinduLunisolarCalendar("2026-03-28", "2026-03-20", "days") // "-P8D"
 * @example diffDateAsDurationInHinduLunisolarCalendar("1983-04-13", "2026-01-01", "days") // ""
 */
export function diffDateAsDurationInHinduLunisolarCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
): string {
  return diffComputedDate(HINDU_LUNISOLAR_CALENDAR, date1, date2, unit);
}
