import { calendarDateOf } from "../../internal/calendarDateString";

/**
 * Read the era of a calendar-annotated date.
 *
 * - The digits are the ISO 8601 date; the `[u-ca=<id>]` annotation names the calendar (RFC 9557
 *   §3.3). A date-time is read as its date.
 * - The era code Temporal reads: a lowercase Intl era/monthCode Table 2 code (§4.1.9), such as `"reiwa"`, `"ce"` or `"ap"`.
 * - Returns "" for an ISO date with no annotation or `[u-ca=iso8601]`, which has no era; use `isValidCalendarDate` to tell this from invalid input.
 * - Accepts what `isValidCalendarDate` accepts; `chinese` and `dangi` are refused.
 * - Returns "" on invalid input.
 *
 * @param value ISO date or date-time string with at most one `u-ca` annotation
 * @returns The era as a string, or "" on invalid input
 *
 * @example parseEraFromCalendarDate("2024-03-20[u-ca=japanese]") // "reiwa"
 * @example parseEraFromCalendarDate("2019-04-30[u-ca=japanese]") // "heisei"
 * @example parseEraFromCalendarDate("0000-12-31[u-ca=gregory]") // "bce"
 * @example parseEraFromCalendarDate("2024-03-20") // ""
 * @example parseEraFromCalendarDate("2024-03-20[u-ca=chinese]") // ""
 * @example parseEraFromCalendarDate("invalid") // ""
 */
export function parseEraFromCalendarDate(value: string): string {
  try {
    const date = calendarDateOf(value);
    return date?.era ?? "";
  } catch {
    // Never throws (Core Rule 3): a hostile argument is invalid input.
    return "";
  }
}
