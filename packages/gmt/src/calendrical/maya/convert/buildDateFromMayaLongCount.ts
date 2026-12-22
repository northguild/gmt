import {
  mayaEpochDayOf,
  parseMayaLongCount,
} from "../../../internal/computedCalendar/maya";
import {
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../../internal/epochDay";

/**
 * Build the ISO 8601 date of a Maya Long Count.
 *
 * Temporal has no calendar id for the Maya calendar, so the date comes back as ISO.
 *
 * - `longCount` is `baktun.katun.tun.winal.kin`: five decimal places without padding, katun and
 *   tun 0 to 19, winal 0 to 17, kin 0 to 19, and baktun any integer (a leading `-` only). Nothing
 *   is trimmed or converted: `"09.12.11.05.18"`, `"13.0.0.0"` and `"+13.0.0.0.0"` are `""`.
 * - `correlation` is the Julian Day Number of Long Count `0.0.0.0.0`. 584283 and 584285 are the
 *   most cited; the same count is two days apart between them. GMT picks none. Any integer naming
 *   a day in Temporal's range is accepted; anything else is `""`.
 * - The epoch is `0.0.0.0.0` (the monuments write that day `13.0.0.0.0`).
 * - Returns the `Temporal.PlainDate#toString()` form, or `""` outside TC39 `ISODateWithinLimits`
 *   (`-271821-04-19` to `+275760-09-13`).
 * - Never throws. Cost: O(1).
 *
 * @param longCount Long Count such as "13.0.0.0.0"
 * @param correlation Julian Day Number of Long Count 0.0.0.0.0, such as 584283
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromMayaLongCount("13.0.0.0.0", 584283) // "2012-12-21"
 * @example buildDateFromMayaLongCount("13.0.0.0.0", 584285) // "2012-12-23"
 * @example buildDateFromMayaLongCount("-1.19.19.17.19", 584283) // "-003113-08-10"
 * @example buildDateFromMayaLongCount("707.6.14.3.6", 584283) // "" (past Temporal's range)
 * @example buildDateFromMayaLongCount("9.12.11.18.0", 584283) // "" (winal 18)
 * @example buildDateFromMayaLongCount("09.12.11.05.18", 584283) // ""
 */
export function buildDateFromMayaLongCount(
  longCount: string,
  correlation: number,
): string {
  try {
    const epochDay = mayaEpochDayOf(correlation);
    const n = parseMayaLongCount(longCount);
    if (epochDay === null || n === null) {
      return "";
    }
    const day = epochDay + n;
    return day >= MIN_EPOCH_DAY && day <= MAX_EPOCH_DAY
      ? isoDateString(day)
      : "";
  } catch {
    return "";
  }
}
