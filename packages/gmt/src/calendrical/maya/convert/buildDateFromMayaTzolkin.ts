import {
  mayaEpochDayOf,
  mayaTzolkinOnOrBefore,
  readMayaTzolkin,
} from "../../../internal/computedCalendar/maya";
import {
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
  epochDayOfDate,
  isoDateString,
} from "../../../internal/epochDay";
import { plainDateOf } from "../../../internal/inputChecks";
import type { MayaTzolkinDate } from "../../../types";

/**
 * Find the latest ISO 8601 date on or before `onOrBefore` that has a given Tzolkʼin position.
 *
 * The Tzolkʼin has no year count, so a position repeats every 260 days (Reingold & Dershowitz,
 * _Calendrical Calculations_ 4th ed. §11.2, `mayan-tzolkin-on-or-before`). The result is the latest
 * date that has the position, and `onOrBefore` itself counts.
 *
 * - `tzolkin.number` is 1 to 13 and `tzolkin.name` 1 to 20 (1 is Imix, 20 is Ajaw). Each must be an
 *   integer; nothing is converted. Any other value gives `""`.
 * - `tzolkin` has the shape `convertDateToMayaTzolkin` returns, so a read result passes straight
 *   back in. A function carrying the properties counts as an object; each property is read once and
 *   extra properties are ignored.
 * - `onOrBefore` is an ISO 8601 date (`"2012-12-21"`). A date-time, an annotation, a zone bracket
 *   or a non-string gives `""`.
 * - `correlation` is the Julian Day Number of Long Count `0.0.0.0.0`; 584283 and 584285 are the most
 *   cited. It must be an integer whose day lies in TC39 `ISODateWithinLimits`; anything else gives
 *   `""`. GMT has no default.
 * - A match before `-271821-04-19` (TC39 `ISODateWithinLimits`) gives `""`.
 * - For the first occurrence on or after a date, pass that date plus 259 days (`addDate`); for
 *   strictly after, plus 260.
 * - Never throws. Cost: O(1), closed form, no day scan.
 *
 * @param tzolkin Tzolkʼin position
 * @param onOrBefore ISO 8601 date the result is on or before
 * @param correlation Julian Day Number of Long Count 0.0.0.0.0
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromMayaTzolkin({ number: 8, name: 11 }, "2026-12-22", 584283) // "2026-06-22"
 * @example buildDateFromMayaTzolkin({ number: 8, name: 11 }, "2026-12-22", 584285) // "2026-06-24"
 * @example buildDateFromMayaTzolkin({ number: 4, name: 20 }, "2012-12-21", 584283) // "2012-12-21" (the day counts)
 * @example buildDateFromMayaTzolkin({ number: 4, name: 20 }, "2012-12-20", 584283) // "2012-04-05" (260 days earlier)
 * @example buildDateFromMayaTzolkin({ number: 14, name: 20 }, "2012-12-21", 584283) // ""
 * @example buildDateFromMayaTzolkin({ number: 3, name: 3 }, "-271821-04-19", 584283) // "" (match is out of range)
 */
export function buildDateFromMayaTzolkin(
  tzolkin: MayaTzolkinDate,
  onOrBefore: string,
  correlation: number,
): string {
  try {
    const position = readMayaTzolkin(tzolkin);
    if (position === null) {
      return "";
    }
    const epochDay = mayaEpochDayOf(correlation);
    const date = plainDateOf(onOrBefore);
    if (epochDay === null || date === null) {
      return "";
    }
    const result =
      mayaTzolkinOnOrBefore(position, epochDayOfDate(date) - epochDay) +
      epochDay;
    return result < MIN_EPOCH_DAY || result > MAX_EPOCH_DAY
      ? ""
      : isoDateString(result);
  } catch {
    return "";
  }
}
