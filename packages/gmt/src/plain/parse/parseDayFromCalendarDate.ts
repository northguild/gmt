import { calendarDateOf } from "../../internal/calendarDateString";

/**
 * Read the day of month of a calendar-annotated date.
 *
 * - The digits are the ISO 8601 date; the `[u-ca=<id>]` annotation names the calendar (RFC 9557
 *   §3.3). A date-time is read as its date.
 * - The day of the month in that calendar.
 * - Returns an unpadded base-10 integer, not an ISO date component: unlike `parseYearFromDate` (`"0005"`) and `parseDayFromDate` (`"05"`), which return ISO digits.
 * - Accepts what `isValidCalendarDate` accepts; `chinese` and `dangi` are refused.
 * - Returns "" on invalid input.
 *
 * @param value ISO date or date-time string with at most one `u-ca` annotation
 * @returns The day of month as a string, or "" on invalid input
 *
 * @example parseDayFromCalendarDate("2024-03-20[u-ca=japanese]") // "20"
 * @example parseDayFromCalendarDate("2024-03-19[u-ca=persian]") // "29"
 * @example parseDayFromCalendarDate("2024-03-20") // "20"
 * @example parseDayFromCalendarDate("2024-03-20[u-ca=chinese]") // ""
 * @example parseDayFromCalendarDate("invalid") // ""
 */
export function parseDayFromCalendarDate(value: string): string {
  try {
    const date = calendarDateOf(value);
    return date === null ? "" : String(date.day);
  } catch {
    // Never throws (Core Rule 3): a hostile argument is invalid input.
    return "";
  }
}
