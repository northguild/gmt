import {
  formatMayaLongCount,
  mayaEpochDayOf,
  mayaLongCountAt,
} from "../../../internal/computedCalendar/maya";
import { epochDayOfDate } from "../../../internal/epochDay";
import { plainDateOf } from "../../../internal/inputChecks";

/**
 * Read an ISO 8601 date as a Maya Long Count.
 *
 * The Long Count is the Maya count of days from a fixed epoch, written
 * `baktun.katun.tun.winal.kin`. Temporal and CLDR have no id for it, so it is read from an ISO date.
 * It counts days and does not number years, so there are no year fields.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `""`.
 * - `correlation` is the Julian Day Number of Long Count `0.0.0.0.0` (4 Ajaw 8 Kumkʼu). 584283 and
 *   584285 are the most cited; they put a date two days apart. GMT picks none. Any integer naming a
 *   day in Temporal's range is accepted; anything else is `""`.
 * - Arithmetic count: the epoch is `0.0.0.0.0` (the monuments write that day `13.0.0.0.0`), so
 *   `13.0.0.0.0` is the end of the thirteenth baktun. Baktun is any integer: past 19 after about
 *   4772 CE, negative before the epoch. Places below baktun are never negative
 *   (`-1.19.19.17.19` is the day before the epoch).
 * - Range: TC39 `ISODateWithinLimits`, `-271821-04-19` to `+275760-09-13`.
 * - Checked against: Reingold and Dershowitz, _Calendrical Calculations_, Appendix C, 33 sample
 *   dates.
 * - Never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2012-12-21"
 * @param correlation Julian Day Number of Long Count 0.0.0.0.0, such as 584283
 * @returns the Long Count, or "" on invalid input
 *
 * @example convertDateToMayaLongCount("2012-12-21", 584283) // "13.0.0.0.0"
 * @example convertDateToMayaLongCount("2012-12-21", 584285) // "12.19.19.17.18"
 * @example convertDateToMayaLongCount("2026-12-22", 584283) // "13.0.14.3.14"
 * @example convertDateToMayaLongCount("-003113-08-10", 584283) // "-1.19.19.17.19"
 * @example convertDateToMayaLongCount("2024-02-30", 584283) // ""
 * @example convertDateToMayaLongCount("2012-12-21", 584283.5) // ""
 */
export function convertDateToMayaLongCount(
  value: string,
  correlation: number,
): string {
  try {
    const epochDay = mayaEpochDayOf(correlation);
    const date = plainDateOf(value);
    if (epochDay === null || date === null) {
      return "";
    }
    return formatMayaLongCount(
      mayaLongCountAt(epochDayOfDate(date) - epochDay),
    );
  } catch {
    return "";
  }
}
