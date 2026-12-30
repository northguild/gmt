import { calendarEraNamesFor } from "../../internal/calendarNames";
import type { LocaleNameStyle } from "./getLocaleMonthNames";

/**
 * Return a locale's era names, oldest first. Gregorian (`[BCE-label, CE-label]`) unless the tag
 * names another calendar with `-u-ca-`.
 *
 * - Uses the host runtime's `Intl` data, so output depends on the runtime's ICU build (full-ICU
 *   runtimes localize every locale; partial-ICU runtimes fall back to English).
 * - The `-u-ca-` subtag names the calendar (ECMA-402). Without it the names are Gregorian, whatever
 *   calendar the locale uses by default: `"th-TH"` gives the two Gregorian names,
 *   `"th-TH-u-ca-buddhist"` the Buddhist one.
 * - The eras are all of the calendar's own, each as `formatDate` prints it. One the host cannot
 *   name is left out: some hosts have no name for the Islamic era before the Hijra. Two eras the
 *   host prints alike are both listed.
 * - `chinese`, `dangi` and `iso8601` have no eras, so they give `[]`.
 * - `iso8601` text has no era to count on (some hosts print a narrow one): in `"en-u-ca-iso8601"`, `formatDate` writes the
 *   years -100 and 101 as the same text. Name `gregory`, or nothing, for text with an era.
 * - Returns `[]` if `locale` is not a well-formed BCP 47 tag (ECMA-402 `IsWellFormedLanguageTag`),
 *   or names a calendar outside `CalendarSystem` (`islamic`, `islamic-rgsa`).
 *   A well-formed tag with no matching locale data is not an error: it falls back to the host's
 *   default locale, as ECMA-402 `ResolveLocale` requires.
 *
 * @param locale BCP 47 locale tag (e.g. "fr-FR", "en-u-ca-japanese"), or a preference list of tags (ECMA-402; the first with locale data is read). Required: omitted, or an empty list (which ECMA-402 would resolve to the host default), returns []
 * @param style Optional name style: `"long"` (default), `"short"`, or `"narrow"`
 * @returns the era names, oldest first, or `[]` on invalid input or a calendar without eras
 *
 * @example getLocaleEraNames("en-GB") // ["Before Christ", "Anno Domini"]
 * @example getLocaleEraNames("de-DE", "short") // ["v. Chr.", "n. Chr."]
 * @example getLocaleEraNames("ja-JP", "narrow") // ["BC", "AD"]
 * @example getLocaleEraNames("th-TH-u-ca-buddhist") // ["พุทธศักราช"]
 * @example getLocaleEraNames("en-u-ca-japanese") // ["Before Christ", "Anno Domini", "Meiji", "Taishō", "Shōwa", "Heisei", "Reiwa"]
 * @example getLocaleEraNames("en-u-ca-chinese") // []
 * @example getLocaleEraNames("en-u-ca-iso8601") // []
 * @example getLocaleEraNames("not-a-locale-!!") // []
 * @example getLocaleEraNames(["fr-FR", "en-US"]) // ["avant Jésus-Christ", "après Jésus-Christ"]
 */
export function getLocaleEraNames(
  locale: string | string[],
  style: LocaleNameStyle = "long",
): string[] {
  return calendarEraNamesFor(locale, style);
}
