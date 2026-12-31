// fallow-ignore-file code-duplication -- sibling variant keeps its own guard, parse and try/catch, by design
import { calendarMonthNamesFor } from "../../internal/calendarNames";

/**
 * The calendar-name styles supported by GMT's locale name lookups.
 *
 * These mirror the `month`/`weekday` options of `Intl.DateTimeFormat`
 * rather than inventing a GMT-specific vocabulary.
 */
export type LocaleNameStyle = "long" | "short" | "narrow";

/**
 * Return a locale's month names in calendar order. Gregorian unless the tag names another calendar
 * with `-u-ca-`.
 *
 * - Uses the host runtime's `Intl` data, so output depends on the runtime's ICU build (full-ICU
 *   runtimes localize every locale; partial-ICU runtimes fall back to English).
 * - The `-u-ca-` subtag names the calendar (ECMA-402). Without it the names are Gregorian, whatever
 *   calendar the locale uses by default: `"fa-IR"` gives Gregorian names, `"fa-IR-u-ca-persian"`
 *   Persian ones.
 * - 12 names, or 13 for `coptic`, `ethiopic` and `ethioaa`.
 * - The names are those of a year without a leap month. To read a leap month's name, format a date
 *   in it: `formatDate("2024-02-24", "en-u-ca-hebrew", { month: "long" })`.
 * - Returns `[]` if `locale` is not a well-formed BCP 47 tag (ECMA-402 `IsWellFormedLanguageTag`),
 *   or names a calendar outside `CalendarSystem` (`islamic`, `islamic-rgsa`).
 *   A well-formed tag with no matching locale data is not an error: it falls back to the host's
 *   default locale, as ECMA-402 `ResolveLocale` requires.
 *
 * @param locale BCP 47 locale tag (e.g. "fr-FR", "en-u-ca-hebrew"), or a preference list of tags (ECMA-402; the first with locale data is read). Required: omitted, or an empty list (which ECMA-402 would resolve to the host default), returns []
 * @param style Optional name style: `"long"` (default), `"short"`, or `"narrow"`
 * @returns the month names in calendar order, or `[]` on invalid input
 *
 * @example getLocaleMonthNames("ja-JP") // ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"]
 * @example getLocaleMonthNames("de-DE", "short") // ["Jan", "Feb", "Mär", ... "Dez"]
 * @example getLocaleMonthNames("fr-FR", "narrow") // ["J", "F", "M", ... "D"]
 * @example getLocaleMonthNames("en-u-ca-hebrew") // ["Tishri", "Heshvan", "Kislev", ... "Elul"]
 * @example getLocaleMonthNames("hi-IN-u-ca-indian") // ["चैत्र", "वैशाख", ... "फाल्गुन"]
 * @example getLocaleMonthNames("en-u-ca-islamic") // []
 * @example getLocaleMonthNames("not-a-locale-!!") // []
 * @example getLocaleMonthNames(["fr-FR", "en-US"]) // ["janvier", "février", …, "décembre"]
 */
export function getLocaleMonthNames(
  locale: string | string[],
  style: LocaleNameStyle = "long",
): string[] {
  return calendarMonthNamesFor(locale, style);
}
