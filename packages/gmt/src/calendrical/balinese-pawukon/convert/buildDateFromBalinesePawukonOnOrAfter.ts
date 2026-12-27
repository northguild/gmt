import {
  pawukonOnOrAfter,
  readPawukonPosition,
} from "../../../internal/computedCalendar/pawukon";
import {
  epochDayOfDate,
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../../internal/epochDay";
import { plainDateOf } from "../../../internal/inputChecks";
import type { BalinesePawukonPosition } from "../../../types/balinese-pawukon-date";

/**
 * Find the first ISO 8601 date on or after `onOrAfter` that is a given day of the Balinese Pawukon.
 *
 * - A wuku and a day of the week name one day of the 210-day cycle, so the date repeats every 210
 *   days. `onOrAfter` itself counts.
 * - `position.wuku` is 1 to 30 (1 is Sinta) and `position.dayOfWeek` 1 to 7. Each must be an
 *   integer; nothing is converted. Any other value gives `""`.
 * - `dayOfWeek` is the ISO number, Monday 1 to Sunday 7: Soma 1, Anggara 2, Buda 3, Wraspati 4,
 *   Sukra 5, Saniscara 6, Redite 7. A wuku starts on Sunday, so `7` is its first day, not its last.
 * - A result of `convertDateToBalinesePawukon` passes straight back in: only `wuku` and
 *   `dayOfWeek` are read, so editing its `day` has no effect. A function carrying the properties
 *   counts as an object; each property is read once and other properties are ignored.
 * - `onOrAfter` is an ISO 8601 date (`"2026-06-17"`). A date-time, an annotation, a zone or a value
 *   that is not a string gives `""`.
 * - A match after `+275760-09-13` (TC39 `ISODateWithinLimits`) gives `""`, never another match.
 * - For the next match strictly after a date, pass the day after it.
 * - The Balinese day starts at sunrise. The ISO date returned is the one on whose sunrise the
 *   Balinese day begins; before that sunrise the Balinese day is the day before. GMT does not
 *   compute the sunrise.
 * - Never throws. Cost: O(1).
 *
 * @param position Wuku and day of the week
 * @param onOrAfter ISO 8601 date the result is on or after
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromBalinesePawukonOnOrAfter({ wuku: 11, dayOfWeek: 3 }, "2026-06-17") // "2026-06-17" (the day counts)
 * @example buildDateFromBalinesePawukonOnOrAfter({ wuku: 11, dayOfWeek: 3 }, "2026-06-18") // "2027-01-13"
 * @example buildDateFromBalinesePawukonOnOrAfter({ wuku: 12, dayOfWeek: 6 }, "2026-06-17") // "2026-06-27" (Kuningan)
 * @example buildDateFromBalinesePawukonOnOrAfter({ wuku: 20, dayOfWeek: 7 }, "+275760-09-13") // "" (match is out of range)
 */
export function buildDateFromBalinesePawukonOnOrAfter(
  position: BalinesePawukonPosition,
  onOrAfter: string,
): string {
  try {
    const read = readPawukonPosition(position);
    if (read === null) {
      return "";
    }
    const date = plainDateOf(onOrAfter);
    if (date === null) {
      return "";
    }
    const result = pawukonOnOrAfter(read, epochDayOfDate(date));
    return result < MIN_EPOCH_DAY || result > MAX_EPOCH_DAY
      ? ""
      : isoDateString(result);
  } catch {
    return "";
  }
}
