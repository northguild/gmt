import { JULIAN_CALENDAR } from "../../../internal/computedCalendar/julian";
import { formatJulianFamilyDate } from "../../../internal/computedCalendar/julianFamilyText";
import type { JulianCalendarFormatOptions } from "../../../types/julian-calendar-date";

/**
 * Format an ISO 8601 date as its date in the proleptic Julian calendar, in a locale's own words.
 *
 * CLDR has no Julian calendar, so no Julian names exist; the Julian and Gregorian calendars share
 * their month names and eras, so every word is the host's `gregory` text, and numbers come in the
 * locale's own digits.
 *
 * - `value` is what `isValidDate` accepts. A date-time, an annotation or a value that is not a
 *   string gives `""`.
 * - `options` are read as `formatDate` reads them: `null` gives `""` and any other non-object
 *   formats with the defaults. A `calendar`, `timeZone`, `timeStyle` or time field gives `""`.
 * - A `-u-ca-` key in `locale` is overridden by the Gregorian names; `-u-nu-` is honoured.
 * - The text carries no "Julian" or "Old Style" label. An era shows only when the locale's pattern
 *   or the `era` option asks for it, as `formatDate` prints the Gregorian year.
 * - The weekday is the real day's. Returns `""` when the host cannot write the date.
 *
 * @param value ISO 8601 calendar date, such as "2024-01-07"
 * @param locale optional BCP 47 locale identifier, or a preference list of tags
 * @param options optional date options
 * @returns the localized Julian calendar date, or "" on invalid input
 *
 * @example formatDateInJulianCalendar("2024-01-07", "en-US", { dateStyle: "full" }) // "Sunday, December 25, 2023"
 * @example formatDateInJulianCalendar("1900-03-13", "de-DE", { dateStyle: "long" }) // "29. Februar 1900"
 * @example formatDateInJulianCalendar("0000-12-29", "en-US", { year: "numeric", era: "short" }) // "1 BC"
 * @example formatDateInJulianCalendar("2024-01-07", "en-US", { calendar: "julian" } as never) // ""
 * @example formatDateInJulianCalendar("2024-01-07T00:00") // ""
 */
export function formatDateInJulianCalendar(
  value: string,
  locale?: string | string[],
  options?: JulianCalendarFormatOptions,
): string {
  return formatJulianFamilyDate(JULIAN_CALENDAR, value, locale, options);
}
