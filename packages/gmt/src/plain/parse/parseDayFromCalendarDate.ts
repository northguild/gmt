import { calendarDateOf } from "../../internal/calendarDateString";
import { isLunisolar } from "../../internal/lunisolar";
import { calendarFieldsOf } from "../../internal/temporalCompat";

/**
 * Read the day of month of a calendar-annotated date.
 *
 * - The digits are the ISO 8601 date; the `[u-ca=<id>]` annotation names the calendar (RFC 9557
 *   §3.3). A date-time is read as its date.
 * - The day of the month in that calendar.
 * - Returns an unpadded base-10 integer, not an ISO date component: unlike `parseYearFromDate` (`"0005"`) and `parseDayFromDate` (`"05"`), which return ISO digits.
 * - Accepts what `isValidCalendarDate` accepts, including `chinese` and `dangi`, which GMT computes itself. Read through the GMT engine, never the host.
 * - Returns "" on invalid input.
 *
 * @param value ISO date or date-time string with at most one `u-ca` annotation
 * @returns The day of month as a string, or "" on invalid input
 *
 * @example parseDayFromCalendarDate("2024-03-20[u-ca=japanese]") // "20"
 * @example parseDayFromCalendarDate("2024-03-19[u-ca=persian]") // "29"
 * @example parseDayFromCalendarDate("2024-03-20") // "20"
 * @example parseDayFromCalendarDate("2024-07-10[u-ca=chinese]") // "5"
 * @example parseDayFromCalendarDate("invalid") // ""
 */
export function parseDayFromCalendarDate(value: string): string {
  try {
    const date = calendarDateOf(value);
    if (date === null) return "";
    // chinese and dangi are read by GMT's engine, never the host (compat exception).
    if (isLunisolar(date.calendarId)) {
      const f = calendarFieldsOf(date, date.calendarId);
      return String(f.day);
    }
    return String(date.day);
  } catch {
    // Never throws (Core Rule 3): a hostile argument is invalid input.
    return "";
  }
}
