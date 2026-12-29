import { plainDateOf } from "../../internal/inputChecks";
import { normalizeDateTime } from "../../internal";
import { plainDateFormatOptions } from "../../internal/plainFormatOptions";
import type { DateTimeFormatOptions } from "../../types";
import { readDateTimeFormatOptions } from "../../internal/readDateTimeFormatOptions";
import {
  cachedFormatter,
  checkFormatterArguments,
} from "../../internal/formatterCache";

/**
 * Return a localized string for a PlainDate ISO input using Intl options.
 *
 * - Formats as Temporal's ECMA-402 PlainDate format (`PlainDate#toLocaleString`) does, through
 *   the runtime's `Intl.DateTimeFormat`: the requested fields and widths are kept, and
 *   `timeZoneName` is ignored (a PlainDate has no zone).
 * - Accepts optional BCP 47 locale and Intl.DateTimeFormatOptions.
 * - Takes a bare ISO date. To write it in another calendar, name the calendar in the locale; a
 *   `[u-ca=…]` annotation on the value gives `""`. To drop an annotation first, call
 *   `convertDateToCalendar(value, "iso8601")`.
 * - Returns "" for invalid input, for a `timeStyle` (with or without `dateStyle`) and for only
 *   time fields, where `PlainDate#toLocaleString` throws a TypeError. Returns "" too for the first
 *   date of the range, `-271821-04-19`: its midnight UTC is before the first instant, so
 *   `PlainDate#toLocaleString` throws a RangeError.
 * - Output is normalized: dash separators become ASCII "-" (unspaced between digits, spaced
 *   otherwise), no-break, narrow and thin spaces become U+0020, and bidi marks are removed.
 * - In an Islamic calendar, some hosts write a date before the Hijra as a negative year in the
 *   one era AH (ICU-23327). There a text that would show the year or the era is refused: the
 *   result is `""`.
 * - **Compatibility:** before 1.16.0 some locales and calendars lost a requested width (ja-JP with
 *   the japanese calendar and `month: "long"` gave `"R6/2"`), `timeZoneName` alone returned `""`,
 *   and a `timeStyle` beside `dateStyle` was ignored. Pass the numeric fields to keep the numeric
 *   text, and pass only `dateStyle` to keep the styled text.
 * - `options` null returns `""`, as ECMA-402's CoerceOptionsToObject rejects it. Any
 *   other non-object — a string, a number, a boolean — formats with the defaults, as
 *   `Intl.DateTimeFormat` does: CoerceOptionsToObject calls ToObject on it and the wrapper
 *   carries no recognised option. Only `null` and `undefined` are special-cased.
 * - A `chinese` or `dangi` date prints GMT's fields (Intl era/monthCode §1.1 Table 1), in the
 *   runtime's own words: each date part's text is the runtime's name for that field. The weekday
 *   and the time of day come from the real date.
 *   It returns `""` when the host cannot write any date of that year (far from today, the
 *   host's ICU4C throws for some dates from about +069272 and for most from about +070784).
 *
 * @param value ISO PlainDate string
 * @param locale optional BCP 47 locale identifier (default: runtime default), or a preference list of tags (ECMA-402)
 * @param options optional Intl.DateTimeFormatOptions
 * @returns localized date string or "" on invalid input
 *
 * @example formatDate("2024-03-15", "pt-BR", { year: "numeric", month: "long", day: "numeric" }) // "15 de março de 2024"
 * @example formatDate("2024-03-15", "de-DE", { year: "numeric", month: "long", day: "numeric" }) // "15. März 2024"
 * @example formatDate("2024-02-03", "ja-JP-u-ca-japanese", { year: "numeric", month: "long" }) // "令和6年2月"
 * @example formatDate("2024-02-03", "ja-JP-u-ca-japanese", { year: "numeric", month: "numeric" }) // "R6/2" — the pre-1.16.0 text
 * @example formatDate("2024-02-03", "hi-IN", { timeZoneName: "long" }) // "3/2/2024"
 * @example formatDate("2024-02-03", "en-GB", { dateStyle: "short", timeStyle: "short" }) // "" — a PlainDate has no time
 * @example formatDate("2024-02-03", "en-GB", { dateStyle: "short" }) // "03/02/2024" — the pre-1.16.0 text
 * @example formatDate("2024-03-20", "en-u-ca-hebrew", { dateStyle: "long" }) // "10 Adar II 5784"
 * @example formatDate("2024-03-20[u-ca=hebrew]", "en") // "" (name the calendar in the locale)
 * @example formatDate("invalid") // ""
 * @example formatDate("2024-02-03", ["fr-FR", "en-US"], { year: "numeric", month: "2-digit", day: "2-digit" }) // "03/02/2024" (the first listed locale)
 */
export function formatDate(
  value: string,
  locale?: string | string[],
  options?: DateTimeFormatOptions,
): string {
  const valueParsed = plainDateOf(value);
  if (valueParsed === null) {
    return "";
  }

  try {
    // The runtime's Intl.DateTimeFormat formats the date's instant at the UTC
    // anchor with the options Temporal's PlainDate format resolves to
    // (CreateDateTimeFormat ~date~, ~date~), so the requested fields and
    // widths are kept. Constructing with the caller's options first surfaces
    // the TypeError or RangeError Intl.DateTimeFormat raises for invalid ones.
    const read = readDateTimeFormatOptions(options);
    checkFormatterArguments("DateTimeFormat", locale, read);
    // CreateDateTimeFormat: required ~date~ with a timeStyle is a TypeError.
    if (read.timeStyle !== undefined) {
      return "";
    }
    const resolved = plainDateFormatOptions(read);
    if (resolved === null) {
      return "";
    }
    const epochMilliseconds =
      valueParsed.toZonedDateTime("UTC").epochMilliseconds;
    return normalizeDateTime(
      cachedFormatter("DateTimeFormat", locale, resolved).format(
        epochMilliseconds,
      ),
    );
  } catch {
    return "";
  }
}
