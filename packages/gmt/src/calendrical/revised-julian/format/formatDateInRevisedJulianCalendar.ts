import { REVISED_JULIAN_CALENDAR } from "../../../internal/computedCalendar/revisedJulian";
import { formatJulianFamilyDate } from "../../../internal/computedCalendar/julianFamilyText";
import type { RevisedJulianCalendarFormatOptions } from "../../../types/revised-julian-calendar-date";

/**
 * Format an ISO 8601 date as its date in the Revised Julian calendar (Milanković, adopted 1923; proleptic, years from
 * January 1), in a locale's own words. It equals the Gregorian calendar from 1600-03-01 to 2800-02-28.
 *
 * CLDR has no Revised Julian calendar, so no names exist; it shares
 * the Gregorian calendar's month names and eras, so every word is the host's `gregory` text, and numbers come in the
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
 * @param value ISO 8601 calendar date, such as "2024-12-25"
 * @param locale optional BCP 47 locale identifier, or a preference list of tags
 * @param options optional date options
 * @returns the localized Revised Julian calendar date, or "" on invalid input
 *
 * @see formatDateInJulianCalendar for the Julian calendar
 *
 * @example formatDateInRevisedJulianCalendar("2800-02-29", "en-US", { dateStyle: "full" }) // "Tuesday, March 1, 2800"
 * @example formatDateInRevisedJulianCalendar("2900-02-28", "de-DE", { dateStyle: "long" }) // "29. Februar 2900"
 * @example formatDateInRevisedJulianCalendar("2024-12-25", "en-US", { calendar: "revised-julian" } as never) // ""
 * @example formatDateInRevisedJulianCalendar("2024-12-25T00:00") // ""
 */
export function formatDateInRevisedJulianCalendar(
  value: string,
  locale?: string | string[],
  options?: RevisedJulianCalendarFormatOptions,
): string {
  return formatJulianFamilyDate(
    REVISED_JULIAN_CALENDAR,
    value,
    locale,
    options,
  );
}
