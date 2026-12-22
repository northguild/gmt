import {
  mayaEpochDayOf,
  mayaCalendarRoundOnOrBefore,
  readMayaHaab,
  readMayaTzolkin,
} from "../../../internal/computedCalendar/maya";
import {
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
  epochDayOfDate,
  isoDateString,
} from "../../../internal/epochDay";
import { plainDateOf } from "../../../internal/inputChecks";
import type { MayaHaabDate, MayaTzolkinDate } from "../../../types";

/**
 * Find the latest ISO 8601 date on or before `onOrBefore` that has a given Tzolkʼin and Haabʼ
 * position together, the Calendar Round.
 *
 * The pair repeats every 18,980 days, 52 Haabʼ years (Reingold & Dershowitz, _Calendrical
 * Calculations_ 4th ed. §11.2, `mayan-calendar-round-on-or-before` (11.13)). The result is the latest date
 * that has both positions, and `onOrBefore` itself counts.
 *
 * - Only 18,980 of the 94,900 Tzolkʼin and Haabʼ pairs ever occur, because 260 and 365 share the
 *   factor 5. A pair that never occurs (4 Ajaw 9 Kumkʼu) gives `""`, as a day that does not exist
 *   does in `buildDateFromArmenianCalendarYear`.
 * - `tzolkin.number` is 1 to 13 and `tzolkin.name` 1 to 20 (1 is Imix, 20 is Ajaw). `haab.month` is
 *   1 to 19 (1 is Pop, 18 is Kumkʼu, 19 is Wayebʼ) and `haab.day` 0 to 19, or 0 to 4 in month 19.
 *   Each must be an integer; nothing is converted. Any other value gives `""`.
 * - The objects have the shapes `convertDateToMayaTzolkin` and `convertDateToMayaHaab` return, so
 *   read results pass straight back in. A function carrying the properties counts as an object;
 *   each property is read once and extra properties are ignored.
 * - `onOrBefore` is an ISO 8601 date (`"2012-12-21"`). A date-time, an annotation, a zone bracket
 *   or a non-string gives `""`.
 * - `correlation` is the Julian Day Number of Long Count `0.0.0.0.0`; 584283 and 584285 are the most
 *   cited. It must be an integer whose day lies in TC39 `ISODateWithinLimits`; anything else gives
 *   `""`. GMT has no default.
 * - A match before `-271821-04-19` (TC39 `ISODateWithinLimits`) gives `""`.
 * - For the first occurrence on or after a date, pass that date plus 18,979 days (`addDate`); for
 *   strictly after, plus 18,980.
 * - Never throws. Cost: O(1), closed form, no day scan.
 *
 * @param tzolkin Tzolkʼin position
 * @param haab Haabʼ position
 * @param onOrBefore ISO 8601 date the result is on or before
 * @param correlation Julian Day Number of Long Count 0.0.0.0.0
 * @returns ISO 8601 date, or "" on invalid input or a pair that never occurs
 *
 * @example buildDateFromMayaCalendarRound({ number: 4, name: 20 }, { month: 14, day: 3 }, "2012-12-21", 584283) // "2012-12-21"
 * @example buildDateFromMayaCalendarRound({ number: 4, name: 20 }, { month: 14, day: 3 }, "2012-12-20", 584283) // "1961-01-03" (18,980 days earlier)
 * @example buildDateFromMayaCalendarRound({ number: 4, name: 20 }, { month: 18, day: 8 }, "2026-12-22", 584285) // "1980-03-26"
 * @example buildDateFromMayaCalendarRound({ number: 4, name: 20 }, { month: 18, day: 9 }, "2026-12-22", 584283) // "" (pair never occurs)
 * @example buildDateFromMayaCalendarRound({ number: 4, name: 20 }, { month: 19, day: 5 }, "2026-12-22", 584283) // ""
 */
export function buildDateFromMayaCalendarRound(
  tzolkin: MayaTzolkinDate,
  haab: MayaHaabDate,
  onOrBefore: string,
  correlation: number,
): string {
  try {
    const tzolkinPosition = readMayaTzolkin(tzolkin);
    const haabPosition = readMayaHaab(haab);
    if (tzolkinPosition === null || haabPosition === null) {
      return "";
    }
    const epochDay = mayaEpochDayOf(correlation);
    const date = plainDateOf(onOrBefore);
    if (epochDay === null || date === null) {
      return "";
    }
    const n = mayaCalendarRoundOnOrBefore(
      tzolkinPosition,
      haabPosition,
      epochDayOfDate(date) - epochDay,
    );
    if (n === null) {
      return "";
    }
    const result = n + epochDay;
    return result < MIN_EPOCH_DAY || result > MAX_EPOCH_DAY
      ? ""
      : isoDateString(result);
  } catch {
    return "";
  }
}
