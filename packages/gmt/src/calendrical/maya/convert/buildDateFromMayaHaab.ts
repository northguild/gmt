import {
  mayaEpochDayOf,
  mayaHaabOnOrBefore,
  readMayaHaab,
} from "../../../internal/computedCalendar/maya";
import {
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
  epochDayOfDate,
  isoDateString,
} from "../../../internal/epochDay";
import { plainDateOf } from "../../../internal/inputChecks";
import type { MayaHaabDate } from "../../../types";

/**
 * Find the latest ISO 8601 date on or before `onOrBefore` that has a given Haabʼ position.
 *
 * The Haabʼ has no year count, so a position repeats every 365 days (Reingold & Dershowitz,
 * _Calendrical Calculations_ 4th ed. §11.2, `mayan-haab-on-or-before`). The result is the latest
 * date that has the position, and `onOrBefore` itself counts.
 *
 * - `haab.month` is 1 to 19 (1 is Pop, 18 is Kumkʼu, 19 is Wayebʼ) and `haab.day` 0 to 19, or 0 to 4
 *   in month 19. Each must be an integer; nothing is converted. Any other value gives `""`.
 * - `haab` has the shape `convertDateToMayaHaab` returns, so a read result passes straight back in.
 *   A function carrying the properties counts as an object; each property is read once and extra
 *   properties are ignored.
 * - `onOrBefore` is an ISO 8601 date (`"2012-12-21"`). A date-time, an annotation, a zone bracket
 *   or a non-string gives `""`.
 * - `correlation` is the Julian Day Number of Long Count `0.0.0.0.0`; 584283 and 584285 are the most
 *   cited. It must be an integer whose day lies in TC39 `ISODateWithinLimits`; anything else gives
 *   `""`. GMT has no default.
 * - A match before `-271821-04-19` (TC39 `ISODateWithinLimits`) gives `""`.
 * - For the first occurrence on or after a date, pass that date plus 364 days (`addDate`); for
 *   strictly after, plus 365.
 * - Never throws. Cost: O(1), closed form, no day scan.
 *
 * @param haab Haabʼ position
 * @param onOrBefore ISO 8601 date the result is on or before
 * @param correlation Julian Day Number of Long Count 0.0.0.0.0
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromMayaHaab({ month: 1, day: 0 }, "2026-12-22", 584283) // "2026-03-30" (0 Pop)
 * @example buildDateFromMayaHaab({ month: 1, day: 0 }, "2026-12-22", 584285) // "2026-04-01"
 * @example buildDateFromMayaHaab({ month: 14, day: 3 }, "2012-12-21", 584283) // "2012-12-21" (the day counts)
 * @example buildDateFromMayaHaab({ month: 14, day: 3 }, "2012-12-20", 584283) // "2011-12-22" (365 days earlier)
 * @example buildDateFromMayaHaab({ month: 19, day: 5 }, "2012-12-21", 584283) // "" (Wayebʼ has days 0 to 4)
 * @example buildDateFromMayaHaab({ month: 3, day: 1 }, "-271821-04-19", 584283) // "" (match is out of range)
 */
export function buildDateFromMayaHaab(
  haab: MayaHaabDate,
  onOrBefore: string,
  correlation: number,
): string {
  try {
    const position = readMayaHaab(haab);
    if (position === null) {
      return "";
    }
    const epochDay = mayaEpochDayOf(correlation);
    const date = plainDateOf(onOrBefore);
    if (epochDay === null || date === null) {
      return "";
    }
    const result =
      mayaHaabOnOrBefore(position, epochDayOfDate(date) - epochDay) + epochDay;
    return result < MIN_EPOCH_DAY || result > MAX_EPOCH_DAY
      ? ""
      : isoDateString(result);
  } catch {
    return "";
  }
}
