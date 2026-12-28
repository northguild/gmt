import { readZoroastrianDate } from "../../../internal/computedCalendar/zoroastrian";
import type {
  ZoroastrianCalendarDate,
  ZoroastrianCalendarVariant,
} from "../../../types/zoroastrian-calendar-date";

/**
 * Read an ISO 8601 date as a date in one of the Zoroastrian calendars.
 *
 * Temporal has no calendar id for them, so the fields come from an ISO date and the result is a
 * plain object. A year has 12 months of 30 days, `M01` (Farvardin) to `M12` (Aspandard), then the
 * Gatha days.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - `variant` names the calendar. No variant is the default, so ask which one a family or community
 *   keeps; a missing or unknown value gives `null`.
 *   `"fasli"` (new year on 21 March, with a leap day in a Gregorian leap year): tied to the
 *   seasons; introduced in Bombay in 1906, and it spread in Iran after 1930.
 *   `"kadmi"` (365 days in every year, year 1 from 16 June 632 Julian): kept by some Parsis since
 *   the 1740s and by some in Yazd.
 *   `"shahenshahi"` (365 days in every year, 30 days behind Kadmi): kept by many Parsis.
 * - `"fasli"` is not the Indian land-revenue "Fasli year", which runs from 1 July to 30 June.
 * - The five Gatha days are `M13`, days 1 to 5; the Fasli leap day is `M13` day 6. It falls on 20
 *   March of a Gregorian leap year, so 2000 has it and 1900 and 2100 do not.
 * - `year` counts from Yazdegerd III; 0 and negative years run back from 1. Shahenshahi has
 *   Kadmi's year numbers, so for 30 days each year it is one year behind.
 * - Dates before a calendar was used are computed by the same rule. Shahenshahi before about 1129
 *   CE is projected back; before about 1006 CE the Gatha days stood after month 8; Fasli dates from
 *   1906.
 * - The Zoroastrian day runs from sunrise to sunrise. The ISO date is the one whose daylight it
 *   holds, so for a time before sunrise pass the date before.
 * - Range: TC39 `ISODateWithinLimits`, `-271821-04-19` to `+275760-09-13`.
 * - Checked against: avesta.org, the New Years of 2016 to 2021.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2026-12-26"
 * @param variant "fasli", "kadmi" or "shahenshahi"
 * @returns the date's Zoroastrian calendar fields, or null on invalid input
 *
 * @example convertDateToZoroastrianCalendar("2026-12-26", "shahenshahi") // { year: 1396, month: 5, monthCode: "M05", day: 14, dayOfYear: 134, daysInMonth: 30, daysInYear: 365, monthsInYear: 13, inLeapYear: false }
 * @example convertDateToZoroastrianCalendar("2026-12-26", "kadmi")?.monthCode // "M06"
 * @example convertDateToZoroastrianCalendar("2026-12-26", "fasli")?.monthCode // "M10"
 * @example convertDateToZoroastrianCalendar("2024-03-20", "fasli")?.day // 6 (the leap day, `M13` 6)
 * @example convertDateToZoroastrianCalendar("2024-02-30", "kadmi") // null
 */
export function convertDateToZoroastrianCalendar(
  value: string,
  variant: ZoroastrianCalendarVariant,
): ZoroastrianCalendarDate | null {
  try {
    return readZoroastrianDate(value, variant);
  } catch {
    return null;
  }
}
