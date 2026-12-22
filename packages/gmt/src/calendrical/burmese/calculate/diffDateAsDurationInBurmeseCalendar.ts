import { BURMESE_CALENDAR } from "../../../internal/computedCalendar/burmese";
import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { Temporal } from "../../../internal/temporal";
import type { DateDurationUnit } from "../../../types";

/**
 * The difference between two ISO 8601 dates as an ISO 8601 duration string, counted in the
 * Burmese calendar.
 *
 * - Both dates are what `isValidDate` accepts: strict ISO 8601 calendar dates.
 * - Intl era/monthCode `NonISODateUntil`: whole years, then months, then days, each the largest
 *   count that does not pass `date2`. `unit` is the largest unit used, singular or plural, as in
 *   `diffDateAsDuration`.
 * - Months count real months, the intercalary month included: a watat year has 13 of them. The
 *   intercalary month sorts before the month it repeats, so 1st Waso (`M03L`) to Waso of the next
 *   year is a whole year.
 * - The years counted are lunar years (1 Tagu to the end of Tabaung), not the ME year printed from
 *   New Year's Day.
 * - No rounding: the result is exact in the largest unit asked for. Equal dates give `"PT0S"`; a
 *   `date2` before `date1` gives a leading `-`.
 * - An invalid date, a date before 1855-04-15 (1217 ME, Tagu 29, the first day this calendar
 *   reads), or a `unit` that is not a date unit returns `""`. The upper end is TC39
 *   `ISODateWithinLimits`.
 * - Since 1312 ME (1950) the dates are those of the Myanmar Calendar Advisory Board's rule; printed
 *   calendars before 1312 ME can differ.
 * - Cost: O(1) for every unit. Never throws.
 *
 * @param date1 ISO 8601 start date
 * @param date2 ISO 8601 end date
 * @param unit the largest unit of the result: `"years"`, `"months"`, `"weeks"` or `"days"`
 * @returns the ISO 8601 duration string, or "" on invalid input
 *
 * @example diffDateAsDurationInBurmeseCalendar("2026-03-18", "2027-04-07", "years") // "P1Y"
 * @example diffDateAsDurationInBurmeseCalendar("2026-03-18", "2027-04-07", "months") // "P13M"
 * @example diffDateAsDurationInBurmeseCalendar("2026-06-29", "2027-07-18", "years") // "P1Y" (1388 M03L 15 -> 1389 M04 15)
 * @example diffDateAsDurationInBurmeseCalendar("2026-06-14", "2026-06-30", "weeks") // "P2W2D"
 * @example diffDateAsDurationInBurmeseCalendar("2027-04-07", "2026-03-18", "months") // "-P13M"
 * @example diffDateAsDurationInBurmeseCalendar("1855-04-14", "1855-04-16", "days") // ""
 */
export function diffDateAsDurationInBurmeseCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
): string {
  return diffComputedDate(BURMESE_CALENDAR, date1, date2, unit);
}
