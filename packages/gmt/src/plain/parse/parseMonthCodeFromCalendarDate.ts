import { calendarDateOf } from "../../internal/calendarDateString";

/**
 * Read the month code of a calendar-annotated date.
 *
 * - The digits are the ISO 8601 date; the `[u-ca=<id>]` annotation names the calendar (RFC 9557
 *   §3.3). A date-time is read as its date.
 * - The month code (Table 5): `M01`-`M12`, `M13` in the Coptic and Ethiopic calendars, `M05L` for the Hebrew leap month.
 * - Accepts what `isValidCalendarDate` accepts; `chinese` and `dangi` are refused.
 * - Returns "" on invalid input.
 *
 * @param value ISO date or date-time string with at most one `u-ca` annotation
 * @returns The month code as a string, or "" on invalid input
 *
 * @example parseMonthCodeFromCalendarDate("2024-03-20[u-ca=japanese]") // "M03"
 * @example parseMonthCodeFromCalendarDate("2024-02-10[u-ca=hebrew]") // "M05L"
 * @example parseMonthCodeFromCalendarDate("2024-09-10[u-ca=ethiopic]") // "M13"
 * @example parseMonthCodeFromCalendarDate("2024-03-20") // "M03"
 * @example parseMonthCodeFromCalendarDate("2024-03-20[u-ca=chinese]") // ""
 * @example parseMonthCodeFromCalendarDate("invalid") // ""
 */
export function parseMonthCodeFromCalendarDate(value: string): string {
  try {
    const date = calendarDateOf(value);
    return date?.monthCode ?? "";
  } catch {
    // Never throws (Core Rule 3): a hostile argument is invalid input.
    return "";
  }
}
