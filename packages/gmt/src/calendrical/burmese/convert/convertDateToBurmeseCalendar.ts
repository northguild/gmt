import { readBurmeseDate } from "../../../internal/computedCalendar/burmese";
import type { BurmeseCalendarDate } from "../../../types/burmese-calendar-date";

/**
 * Read an ISO 8601 date as a date in the Burmese calendar.
 *
 * Temporal has no calendar id for the Burmese calendar, so the fields come from an ISO date and
 * the result is a plain object.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - The calendar is also called the Myanmar calendar.
 * - A month runs from new moon to new moon: waxing days 1–14, full moon on 15, waning after.
 * - A watat year adds the intercalary month `M03L` (1st Waso) before Waso, and a big watat year
 *   also gives Nayon 30 days.
 * - `year` is the lunar year; `solarYear` is the ME year printed on calendars. They differ in the
 *   days of Tagu (or Kason) before New Year.
 * - Since 1312 ME (1950) the dates are those of the Myanmar Calendar Advisory Board's rule. Earlier
 *   dates follow the rule of each era as reconstructed from the records, and printed calendars
 *   before 1312 ME can differ.
 * - Future years follow the 1312 ME rule; the Board can still announce an exception.
 * - Range: ME 1217 New Year's Day, `1855-04-15`, to `+275760-09-13`; outside it, `null`. No
 *   published dates were found for the eras before 1100 ME, so the range starts at 1217 ME.
 * - Checked against: Irwin, _The Burmese & Arakanese Calendars_ (1909), 1855 to 1909; the tables of
 *   Yan Naing Aye's program mmcal, for later years; and the mastheads of _The Global New Light of
 *   Myanmar_, to 2026.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2026-12-21"
 * @returns the date's Burmese calendar fields, or null on invalid input
 *
 * @example convertDateToBurmeseCalendar("2026-12-21") // { year: 1388, month: 10, monthCode: "M09", day: 12, dayOfYear: 279, daysInMonth: 29, daysInYear: 385, monthsInYear: 13, inLeapYear: true, solarYear: 1388, moonPhase: "waxing", fortnightDay: 12 }
 * @example convertDateToBurmeseCalendar("2024-04-16")?.solarYear // 1385 (year 1386: late Tagu)
 * @example convertDateToBurmeseCalendar("2015-07-01")?.monthCode // "M03L"
 * @example convertDateToBurmeseCalendar("2015-07-31")?.moonPhase // "full" (Waso, M04)
 * @example convertDateToBurmeseCalendar("1855-04-14") // null (before the range)
 * @example convertDateToBurmeseCalendar("2024-02-30") // null
 */
export function convertDateToBurmeseCalendar(
  value: string,
): BurmeseCalendarDate | null {
  try {
    return readBurmeseDate(value);
  } catch {
    return null;
  }
}
