import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import { NANAKSHAHI_CALENDAR } from "../../../internal/computedCalendar/nanakshahi";
import type { Temporal } from "../../../internal/temporal";
import type { DateDurationUnit } from "../../../types";

/**
 * The difference between two ISO 8601 dates as an ISO 8601 duration string, counted in the
 * Nanakshahi calendar of 2003, also called Mool Nanakshahi.
 *
 * - Both dates are what `isValidDate` accepts: strict ISO 8601 calendar dates.
 * - Intl era/monthCode `NonISODateUntil`: whole years, then months, then days, each the largest
 *   count that does not pass `date2`. A day the calendar had to clamp does not count as a full
 *   month or year.
 * - `unit` is the largest unit used, singular or plural, as in `diffDateAsDuration`.
 * - No rounding: the result is exact in the largest unit asked for. Equal dates give `"PT0S"`; a
 *   `date2` before `date1` gives a leading `-`.
 * - An invalid date, or a `unit` that is not a date unit, returns `""`.
 * - The calendar has been in official use since 2003. Some bodies replaced it in 2010 and others
 *   still keep it. Dates before 2003 are computed by the same rule. They do not match dates in
 *   historical Sikh documents, which use the Bikrami calendar.
 * - Another calendar has been published under this name since 2010. Its months start on other
 *   days, and GMT does not compute it.
 * - Cost: O(1) for any span. Never throws.
 *
 * @param date1 ISO 8601 start date
 * @param date2 ISO 8601 end date
 * @param unit the largest unit of the result: `"years"`, `"months"`, `"weeks"` or `"days"`
 * @returns the ISO 8601 duration string, or "" on invalid input
 *
 * @example diffDateAsDurationInNanakshahiCalendar("2003-03-14", "2026-12-26", "years") // "P23Y9M12D"
 * @example diffDateAsDurationInNanakshahiCalendar("2003-08-15", "2003-09-14", "months") // "P30D" (a clamped day is not a full month)
 * @example diffDateAsDurationInNanakshahiCalendar("2003-08-15", "2003-09-15", "months") // "P1M1D"
 * @example diffDateAsDurationInNanakshahiCalendar("2004-03-13", "2008-03-13", "months") // "P48M"
 * @example diffDateAsDurationInNanakshahiCalendar("2026-12-26", "2003-03-14", "days") // "-P8688D"
 * @example diffDateAsDurationInNanakshahiCalendar("2024-02-30", "2026-12-26", "days") // ""
 */
export function diffDateAsDurationInNanakshahiCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
): string {
  return diffComputedDate(NANAKSHAHI_CALENDAR, date1, date2, unit);
}
