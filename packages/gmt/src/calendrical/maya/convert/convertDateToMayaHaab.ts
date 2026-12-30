import {
  mayaEpochDayOf,
  mayaHaabAt,
} from "../../../internal/computedCalendar/maya";
import { epochDayOfDate } from "../../../internal/epochDay";
import { plainDateOf } from "../../../internal/inputChecks";
import type { MayaHaabDate } from "../../../types/maya-calendar-date";

/**
 * Read an ISO 8601 date as a day of the Maya Haabʼ.
 *
 * - The Haabʼ is the 365-day count: 18 months of 20 days, then Wayebʼ, 5 days. It has no leap
 *   day and no year count, so a Haabʼ date repeats every 365 days and drifts against the seasons.
 * - `month` is an ordinal, 1 to 19: 1 is Pop, 18 is Kumkʼu, 19 is Wayebʼ. `day` counts from 0,
 *   the month's seating, so a month runs 0 to 19 (0 to 4 in Wayebʼ).
 * - `correlation` is the Julian Day Number of Long Count `0.0.0.0.0` and decides the day. The
 *   two most cited, 584283 and 584285, give Haabʼ dates two days apart. It must be an integer
 *   whose day lies in TC39 `ISODateWithinLimits`; GMT has no default.
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - Range: TC39 `ISODateWithinLimits`, `-271821-04-19` to `+275760-09-13`.
 * - Checked against: Reingold and Dershowitz, _Calendrical Calculations_, Appendix C, 33 sample
 *   dates.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2012-12-21"
 * @param correlation Julian Day Number of Long Count 0.0.0.0.0, such as 584283
 * @returns the day's Haabʼ month and day, or null on invalid input
 *
 * @example convertDateToMayaHaab("2012-12-21", 584283) // { month: 14, day: 3 } (3 Kʼankʼin)
 * @example convertDateToMayaHaab("2026-12-22", 584285) // { month: 14, day: 5 }
 * @example convertDateToMayaHaab("2026-03-29", 584283) // { month: 19, day: 4 } (last day of Wayebʼ)
 * @example convertDateToMayaHaab("2026-03-30", 584283) // { month: 1, day: 0 } (0 Pop)
 * @example convertDateToMayaHaab("2024-02-30", 584283) // null
 * @example convertDateToMayaHaab("2012-12-21", NaN) // null
 */
export function convertDateToMayaHaab(
  value: string,
  correlation: number,
): MayaHaabDate | null {
  try {
    const epoch = mayaEpochDayOf(correlation);
    const date = plainDateOf(value);
    if (epoch === null || date === null) {
      return null;
    }
    return mayaHaabAt(epochDayOfDate(date) - epoch);
  } catch {
    return null;
  }
}
