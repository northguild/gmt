import { readBanglaDate } from "../../../internal/computedCalendar/bangla";
import type {
  BanglaCalendarDate,
  BanglaCalendarRule,
} from "../../../types/bangla-calendar-date";

/**
 * Read an ISO 8601 date as a date in the Bangla calendar of Bangladesh.
 *
 * Temporal has no calendar id for it, so the fields come from an ISO date and the result is a plain
 * object. Months run from Boishakh (`M01`), in mid-April, to Choitro (`M12`).
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - `rule` names the rule: `"1988"` (leap day at the end of Choitro, Bangla years 1395 to 1400),
 *   `"1994"` (14 April New Year, leap day in Falgun, 1401 to 1425), `"2019"` (six months of 31
 *   days, 1426 on). GMT has no default; a missing or unknown value is `null`.
 * - A date outside the years a rule dated is computed by the same rule. Rule `"1988"` gives
 *   14 April 1994 as 31 Choitro 1400, a day official papers called 1 Boishakh 1401. Before
 *   14 April 1988 official papers can differ from every rule here.
 * - This is Bangladesh's calendar. West Bengal's Bengali calendar is astronomical, a different
 *   calculation, so its dates can differ. GMT computes it in the `hindu-solar` module, with the
 *   rule `"bengali"`.
 * - The Bangla day changes at midnight here, as printed dates do, so one Bangla day is one ISO day.
 * - Range: TC39 `ISODateWithinLimits`, `-271821-04-19` to `+275760-09-13`.
 * - Checked against: Bangladesh Gazette notices that print both dates, 1988 to 2024.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2026-12-23"
 * @param rule "1988", "1994" or "2019"
 * @returns the date's Bangla calendar fields, or null on invalid input
 *
 * @example convertDateToBanglaCalendar("2026-12-23", "2019") // { year: 1433, month: 9, monthCode: "M09", day: 8, dayOfYear: 254, daysInMonth: 30, daysInYear: 365, monthsInYear: 12, inLeapYear: false }
 * @example convertDateToBanglaCalendar("2019-10-16", "2019")?.day // 31 (31 Ashwin 1426)
 * @example convertDateToBanglaCalendar("2019-10-16", "1994")?.monthCode // "M07" (1 Kartik 1426)
 * @example convertDateToBanglaCalendar("1994-04-14", "1988")?.year // 1400
 * @example convertDateToBanglaCalendar("2024-02-30", "2019") // null
 * @example convertDateToBanglaCalendar("2026-12-23T00:00", "2019") // null
 */
export function convertDateToBanglaCalendar(
  value: string,
  rule: BanglaCalendarRule,
): BanglaCalendarDate | null {
  try {
    return readBanglaDate(value, rule);
  } catch {
    return null;
  }
}
