import { formatRangeRepaired } from "../../internal/rangeFields";
import { plainDateOf } from "../../internal/inputChecks";
import { normalizeRangeText } from "../../internal";
import { plainDateFormatOptions } from "../../internal/plainFormatOptions";
import type { DateTimeFormatOptions } from "../../types";
import { readDateTimeFormatOptions } from "../../internal/readDateTimeFormatOptions";
import {
  cachedFormatter,
  checkFormatterArguments,
} from "../../internal/formatterCache";
import { keepingDates } from "../../internal/rangeSingles";

/**
 * Format a plain date range using the Temporal Intl.DateTimeFormat formatRange API.
 *
 * - Plain counterpart of `formatZonedRange` — same parameter order and option shape.
 * - Uses Temporal.PlainDate.from for both endpoints; no timezone is involved.
 * - Formats as Temporal's ECMA-402 PlainDate format does, through the runtime's
 *   `Intl.DateTimeFormat#formatRange`: `timeZoneName` is ignored, and a `timeStyle` without
 *   `dateStyle`, or only time fields, returns `""`.
 * - In an Islamic calendar, some hosts write a date before the Hijra as a negative year in the
 *   one era AH (ICU-23327). There a text that would show the year or the era is refused: the
 *   result is `""`.
 * - **Compatibility:** before 1.16.0 `timeZoneName` alone returned `""`; only that sentinel
 *   became a value.
 * - Locale elides shared fields between `start` and `end` (e.g. same month/year).
 * - Returns "" for invalid input on either endpoint.
 * - Output is normalized: dash separators become ASCII "-" (unspaced between digits, spaced
 *   otherwise), no-break, narrow and thin spaces become U+0020, and bidi marks are removed. In a right-to-left locale the
 *   dash is also spaced between digits 0-9, or the page would show the range backwards.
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
 * @param start ISO PlainDate string (range start)
 * @param end ISO PlainDate string (range end)
 * @param locale optional locale tag (default: runtime default), or a preference list of tags (ECMA-402)
 * @param options optional Intl.DateTimeFormatOptions
 * @returns localized range string or "" when invalid
 *
 * @example formatDateRange("2024-02-03", "2024-02-05", "en-GB", { dateStyle: "long" }) // "3 - 5 February 2024"
 * @example formatDateRange("2024-02-03", "2024-06-10", "pt-BR", { dateStyle: "long" }) // "3 de fevereiro - 10 de junho de 2024"
 * @example formatDateRange("2024-02-03", "2024-02-05", "hi-IN", { timeZoneName: "short" }) // "3/2/2024 - 5/2/2024"
 * @example formatDateRange("invalid", "2024-02-05", "ja-JP") // "" (invalid input)
 * @example formatDateRange("2024-02-03", "2024-02-05", ["fr-FR", "en-US"], { dateStyle: "long" }) // "3-5 février 2024" (GMT writes range dashes as ASCII hyphens)
 * @example formatDateRange("2024-02-03", "2024-02-05", "he-IL", { dateStyle: "long" }) // "3 - 5 בפברואר 2024" (right-to-left locale)
 */
export function formatDateRange(
  start: string,
  end: string,
  locale?: string | string[],
  options?: DateTimeFormatOptions,
): string {
  const startParsed = plainDateOf(start);
  const endParsed = plainDateOf(end);
  if (startParsed === null || endParsed === null) {
    return "";
  }

  try {
    // The runtime's Intl.DateTimeFormat formats both dates' instants at the
    // UTC anchor with the options Temporal's PlainDate format resolves to
    // (GetDateTimeFormat ~date~, ~date~, ~relevant~). Constructing with the
    // caller's options first surfaces the TypeError or RangeError
    // Intl.DateTimeFormat raises for invalid ones.
    const read = readDateTimeFormatOptions(options);
    checkFormatterArguments("DateTimeFormat", locale, read);
    const resolved = plainDateFormatOptions(read);
    if (resolved === null) {
      return "";
    }
    const formatter = cachedFormatter("DateTimeFormat", locale, resolved);
    const ms1 = startParsed.toZonedDateTime("UTC").epochMilliseconds;
    const ms2 = endParsed.toZonedDateTime("UTC").epochMilliseconds;
    return normalizeRangeText(
      keepingDates(
        formatRangeRepaired(formatter, resolved, ms1, ms2),
        locale,
        resolved,
        ms1,
        ms2,
      ),
      formatter,
    );
  } catch {
    return "";
  }
}
