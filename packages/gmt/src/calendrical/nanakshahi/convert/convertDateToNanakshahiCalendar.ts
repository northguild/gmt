import { NANAKSHAHI_CALENDAR } from "../../../internal/computedCalendar/nanakshahi";
import { readSolarDate } from "../../../internal/computedCalendar/solarMonths";
import type { NanakshahiCalendarDate } from "../../../types/nanakshahi-calendar-date";

/**
 * Convert an ISO date to its date in the Nanakshahi calendar of 2003, also called Mool
 * Nanakshahi.
 *
 * Temporal has no calendar id for this calendar, so the fields come from an ISO date and the
 * result is a plain object.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - `M01` (Chet) to `M05` have 31 days and `M06` to `M12` (Phagun) 30. Phagun has 31 days when it
 *   holds 29 February. 1 Chet is 14 March every year.
 * - Year 1 starts on 1469-03-14. Year 0 and negative years run back from it.
 * - This is the Nanakshahi calendar of 2003, also called Mool Nanakshahi. Another calendar has been
 *   published under the same name since 2010, and Sikh communities keep one or the other. GMT
 *   computes the 2003 one.
 * - Dates before 2003 are computed by the same rule. They do not match dates in historical Sikh
 *   documents, which use the Bikrami calendar.
 * - Range: TC39 `ISODateWithinLimits`, `-271821-04-19` to `+275760-09-13`.
 * - Checked against: Purewal's tables for 535 and 545 NS and his almanac for 2017, and the American
 *   Sikh Council's calendar for 555 NS.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2026-12-26"
 * @returns the date's Nanakshahi calendar fields, or null on invalid input
 *
 * @example convertDateToNanakshahiCalendar("2026-12-26") // { year: 558, month: 10, monthCode: "M10", day: 13, dayOfYear: 288, daysInMonth: 30, daysInYear: 365, monthsInYear: 12, inLeapYear: false }
 * @example convertDateToNanakshahiCalendar("2024-03-13")?.day // 31 (31 Phagun 555)
 * @example convertDateToNanakshahiCalendar("2024-02-30") // null
 */
export function convertDateToNanakshahiCalendar(
  value: string,
): NanakshahiCalendarDate | null {
  try {
    return readSolarDate(NANAKSHAHI_CALENDAR, value);
  } catch {
    return null;
  }
}
