import {
  mayaEpochDayOf,
  mayaTzolkinAt,
} from "../../../internal/computedCalendar/maya";
import { epochDayOfDate } from "../../../internal/epochDay";
import { plainDateOf } from "../../../internal/inputChecks";
import type { MayaTzolkinDate } from "../../../types/maya-calendar-date";

/**
 * Read an ISO 8601 date as a day of the Maya Tzolkʼin.
 *
 * - The Tzolkʼin is the 260-day count: a number from 1 to 13 and one of 20 day names advance
 *   together each day. It has no year count, so a Tzolkʼin date repeats every 260 days.
 * - `name` is an ordinal, 1 to 20: 1 is Imix, 20 is Ajaw. GMT keeps no name table; spellings
 *   differ between orthographies.
 * - `correlation` is the Julian Day Number of Long Count `0.0.0.0.0` and decides the day, as for
 *   the Long Count. The two most cited correlations, 584283 and 584285, give Tzolkʼin dates two
 *   days apart. It must be an integer whose day lies in TC39 `ISODateWithinLimits`; GMT has no
 *   default.
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - Range: TC39 `ISODateWithinLimits`, `-271821-04-19` to `+275760-09-13`.
 * - Checked against: Reingold and Dershowitz, _Calendrical Calculations_, Appendix C, 33 sample
 *   dates.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2012-12-21"
 * @param correlation Julian Day Number of Long Count 0.0.0.0.0, such as 584283
 * @returns the day's Tzolkʼin number and day-name number, or null on invalid input
 *
 * @example convertDateToMayaTzolkin("2012-12-21", 584283) // { number: 4, name: 20 } (4 Ajaw)
 * @example convertDateToMayaTzolkin("2012-12-21", 584285) // { number: 2, name: 18 }
 * @example convertDateToMayaTzolkin("2026-12-22", 584283) // { number: 9, name: 14 }
 * @example convertDateToMayaTzolkin("2024-02-30", 584283) // null
 * @example convertDateToMayaTzolkin("2012-12-21", 584283.5) // null
 */
export function convertDateToMayaTzolkin(
  value: string,
  correlation: number,
): MayaTzolkinDate | null {
  try {
    const epoch = mayaEpochDayOf(correlation);
    const date = plainDateOf(value);
    if (epoch === null || date === null) {
      return null;
    }
    return mayaTzolkinAt(epochDayOfDate(date) - epoch);
  } catch {
    return null;
  }
}
