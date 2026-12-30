import { keepingDayPeriods } from "../../internal/rangeDayPeriods";
import { formatRangeRepaired } from "../../internal/rangeFields";
import { plainDateTimeOf } from "../../internal/inputChecks";
import { normalizeRangeText } from "../../internal";
import { plainDateTimeFormatOptions } from "../../internal/plainFormatOptions";
import type { DateTimeFormatOptions } from "../../types";
import { readDateTimeFormatOptions } from "../../internal/readDateTimeFormatOptions";
import {
  cachedFormatter,
  checkFormatterArguments,
} from "../../internal/formatterCache";
import { keepingDates } from "../../internal/rangeSingles";

/**
 * Format a plain datetime range using the Temporal Intl.DateTimeFormat formatRange API.
 *
 * - Plain counterpart of `formatZonedRange` — same parameter order and option shape.
 * - Uses Temporal.PlainDateTime.from for both endpoints; no timezone is involved.
 * - Formats as Temporal's ECMA-402 PlainDateTime format does, through the runtime's
 *   `Intl.DateTimeFormat#formatRange`: the requested fields and style widths are kept, `era`
 *   alone still gets the date and time defaults, and `timeZoneName` is ignored.
 * - In an Islamic calendar, some hosts write a date before the Hijra as a negative year in the
 *   one era AH (ICU-23327). There a text that would show the year or the era is refused: the
 *   result is `""`.
 * - **Compatibility:** before 1.16.0 some locales lost a requested width (zh-CN with
 *   `{ year: "numeric", month: "long" }` gave `"2024/2"`), `era` alone dropped the time, and
 *   `timeZoneName` alone returned `""`. Pass the fields the old text showed to keep it.
 * - Locale elides shared fields between `start` and `end` (e.g. same day/month/year).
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
 * @param start ISO PlainDateTime string (range start)
 * @param end ISO PlainDateTime string (range end)
 * @param locale optional locale tag (default: runtime default), or a preference list of tags (ECMA-402)
 * @param options optional Intl.DateTimeFormatOptions
 * @returns localized range string or "" when invalid
 *
 * @example formatDateTimeRange("2024-02-03T09:00:00", "2024-02-03T17:00:00", "en-GB", { dateStyle: "long", timeStyle: "short" }) // "3 February 2024, 09:00-17:00"
 * @example formatDateTimeRange("2024-02-03T09:00:00", "2024-02-10T17:00:00", "pt-BR", { dateStyle: "long", timeStyle: "short" }) // "3 de fevereiro de 2024 às 09:00 - 10 de fevereiro de 2024 às 17:00"
 * @example formatDateTimeRange("2024-02-03T09:00:00", "2024-02-03T17:00:00", "zh-CN", { year: "numeric", month: "long" }) // "2024年2月"
 * @example formatDateTimeRange("2024-02-03T09:00:00", "2024-02-03T17:00:00", "zh-CN", { year: "numeric", month: "numeric" }) // "2024/2" — the pre-1.16.0 text
 * @example formatDateTimeRange("2024-02-03T09:00:00", "2024-02-03T17:00:00", "en-GB", { era: "long" }) // "03/02/2024 Anno Domini, 09:00:00 - 17:00:00"
 * @example formatDateTimeRange("invalid", "2024-02-03T17:00:00", "de-DE") // "" (invalid input)
 * @example formatDateTimeRange("2024-02-03T14:30:45", "2024-02-03T16:46:15", ["fr-FR", "en-US"], { hour: "numeric", minute: "numeric" }) // "14:30 - 16:46"
 * @example formatDateTimeRange("2024-02-03T14:30:45", "2024-02-03T16:46:15", "ar-AE", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) // "14:30 - 16:46" (right-to-left locale)
 */
export function formatDateTimeRange(
  start: string,
  end: string,
  locale?: string | string[],
  options?: DateTimeFormatOptions,
): string {
  const startParsed = plainDateTimeOf(start);
  const endParsed = plainDateTimeOf(end);
  if (startParsed === null || endParsed === null) {
    return "";
  }

  try {
    // The runtime's Intl.DateTimeFormat formats both values' instants at the
    // UTC anchor with the options Temporal's PlainDateTime format resolves to
    // (GetDateTimeFormat ~any~, ~all~, ~relevant~). Constructing with the
    // caller's options first surfaces the TypeError or RangeError
    // Intl.DateTimeFormat raises for invalid ones.
    const read = readDateTimeFormatOptions(options);
    checkFormatterArguments("DateTimeFormat", locale, read);
    const formatOptions = plainDateTimeFormatOptions(read);
    const formatter = cachedFormatter("DateTimeFormat", locale, formatOptions);
    const ms1 = startParsed.toZonedDateTime("UTC").epochMilliseconds;
    const ms2 = endParsed.toZonedDateTime("UTC").epochMilliseconds;
    const out = formatRangeRepaired(formatter, formatOptions, ms1, ms2);
    return normalizeRangeText(
      keepingDates(
        out === null
          ? null
          : keepingDayPeriods(out, locale, formatOptions, ms1, ms2),
        locale,
        formatOptions,
        ms1,
        ms2,
      ),
      formatter,
    );
  } catch {
    return "";
  }
}
