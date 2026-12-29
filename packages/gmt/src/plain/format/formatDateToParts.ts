import { plainDateOf } from "../../internal/inputChecks";
import { plainDateFormatOptions } from "../../internal/plainFormatOptions";
import type { DateTimeFormatOptions } from "../../types";
import { readDateTimeFormatOptions } from "../../internal/readDateTimeFormatOptions";
import {
  cachedFormatter,
  checkFormatterArguments,
} from "../../internal/formatterCache";

/**
 * Return the locale-formatted parts of a PlainDate.
 *
 * - Use the parts instead of a fixed field pattern. A pattern such as UTS #35's `dd/MM/yyyy` fixes
 *   one field order for every locale; ECMA-402's `Intl.DateTimeFormat.prototype.formatToParts`
 *   (§11.3.6; `FormatDateTimeToParts` §11.5.7) returns the fields in the order of the locale's
 *   CLDR date pattern, so the caller controls presentation and the locale keeps control of order.
 * - Each part is `{ type, value }` where `type` is one of:
 *   `"era"`, `"year"`, `"relatedYear"`, `"yearName"`, `"month"`, `"day"`, `"weekday"`,
 *   `"literal"`.
 * - A lunisolar calendar adds two more: `zh-u-ca-chinese` and `ko-u-ca-dangi` emit
 *   `"relatedYear"` (the Gregorian year the cycle falls in) and `"yearName"` (the sexagenary
 *   cycle name) in place of, or beside, `"year"`. Code that looks up a `"year"` part must handle
 *   their absence. This holds for the chinese and dangi dates too.
 * - A `chinese` or `dangi` date prints GMT's fields (Intl era/monthCode §1.1 Table 1), in the
 *   runtime's own words: each date part's text is the runtime's name for that field. The weekday
 *   and the time of day come from the real date.
 *   It returns `[]` when the host cannot write any date of that year (far from today, the
 *   host's ICU4C throws for some dates from about +069272 and for most from about +070784).
 * - The caller should iterate the array as returned; reassembling in a fixed
 *   order reintroduces exactly the bug `formatToParts` exists to avoid.
 * - A PlainDate has no time or zone, so no `hour`/`minute`/`second`/`dayPeriod`/`timeZoneName`
 *   part is ever returned, following Temporal's ECMA-402 PlainDate format: `timeStyle` without
 *   `dateStyle`, or only time fields, yields `[]` (as `formatDate` yields `""`); `timeZoneName` is
 *   ignored. With both `dateStyle` and `timeStyle` the parts keep the date style and drop the
 *   `timeStyle` (the `Intl.DateTimeFormat` entry point, required ~any~), whereas the text sibling
 *   `formatDate` returns `""` (`PlainDate#toLocaleString`, required ~date~, is a TypeError).
 * - The `formatZonedToParts` example below writes the literal before the day period as
 *   `"\u202f"`, U+202F NARROW NO-BREAK SPACE, which Node 22 and 24 return; Node 26 returns an
 *   ordinary space there (see `formatZonedToParts`).
 * - Takes a bare ISO date. To write it in another calendar, name the calendar in the locale; a
 *   `[u-ca=…]` annotation on the value gives `[]`. To drop an annotation first, call
 *   `convertDateToCalendar(value, "iso8601")`.
 * - Returns `[]` for invalid input.
 * - In an Islamic calendar, some hosts write a date before the Hijra as a negative year in the
 *   one era AH (ICU-23327). There a text that would show the year or the era is refused: the
 *   result is `[]`.
 * - **Compatibility:** before 1.16.0 time options leaked a UTC midnight and a `"UTC"` zone name
 *   into the parts. `formatZonedToParts` on the date at midnight UTC returns those parts.
 * - `options` null returns `[]`, as ECMA-402's CoerceOptionsToObject rejects it. Any
 *   other non-object — a string, a number, a boolean — formats with the defaults, as
 *   `Intl.DateTimeFormat` does: CoerceOptionsToObject calls ToObject on it and the wrapper
 *   carries no recognised option. Only `null` and `undefined` are special-cased.
 *
 * @param value ISO PlainDate string
 * @param locale optional BCP 47 locale identifier (default: runtime default), or a preference list of tags (ECMA-402)
 * @param options optional Intl.DateTimeFormatOptions
 * @returns array of `{ type, value }` parts, or `[]` on invalid input
 *
 * @example formatDateToParts("2024-03-15", "zh-CN") // [{ type: "year", value: "2024" }, { type: "literal", value: "/" }, { type: "month", value: "3" }, { type: "literal", value: "/" }, { type: "day", value: "15" }]
 * @example formatDateToParts("2024-03-15", "de-DE") // [{ type: "day", value: "15" }, { type: "literal", value: "." }, { type: "month", value: "3" }, { type: "literal", value: "." }, { type: "year", value: "2024" }]
 * @example formatDateToParts("2024-02-29", "hi-IN", { dateStyle: "full", timeStyle: "full" }) // [{ type: "weekday", value: "गुरुवार" }, { type: "literal", value: ", " }, { type: "day", value: "29" }, { type: "literal", value: " " }, { type: "month", value: "फ़रवरी" }, { type: "literal", value: " " }, { type: "year", value: "2024" }]
 * @example formatDateToParts("2024-02-29", "en-US", { timeStyle: "long" }) // [] — a PlainDate has no time
 * @example formatZonedToParts("2024-02-29T00:00:00+00:00[UTC]", "en-US", { timeStyle: "long" }) // [{ type: "hour", value: "12" }, { type: "literal", value: ":" }, { type: "minute", value: "00" }, { type: "literal", value: ":" }, { type: "second", value: "00" }, { type: "literal", value: "\u202f" }, { type: "dayPeriod", value: "AM" }, { type: "literal", value: " " }, { type: "timeZoneName", value: "UTC" }] — the pre-1.16.0 parts
 * @example formatDateToParts("2024-03-20", "en-u-ca-hebrew", { dateStyle: "long" }) // [{ type: "day", value: "10" }, { type: "literal", value: " " }, { type: "month", value: "Adar II" }, { type: "literal", value: " " }, { type: "year", value: "5784" }]
 * @example formatDateToParts("2024-03-20[u-ca=hebrew]", "en") // [] (name the calendar in the locale)
 * @example formatDateToParts("invalid") // []
 * @example formatDateToParts("2024-02-03", ["fr-FR", "en-US"]) // [{ type: "day", value: "03" }, { type: "literal", value: "/" }, …]
 */
export function formatDateToParts(
  value: string,
  locale?: string | string[],
  options?: DateTimeFormatOptions,
): Array<{
  /**
   * The kind of part, named as ECMA-402 `Intl.DateTimeFormat.prototype.formatToParts` names it: a
   * field such as `"year"`, `"month"` or `"day"`, or `"literal"` for the separator text between
   * fields.
   */
  type: string;
  /**
   * The text of the part in the requested locale, exactly as the formatter wrote it. Joining every
   * `value` in array order gives the whole formatted text.
   */
  value: string;
}> {
  const valueParsed = plainDateOf(value);
  if (valueParsed === null) {
    return [];
  }

  try {
    // Temporal.PlainDate has no formatToParts of its own. The runtime's
    // Intl.DateTimeFormat does the part-level locale work on the date's
    // instant at the UTC anchor; the options are first narrowed to what a
    // PlainDate format may contain, so no time or zone field can appear.
    // Constructing with the caller's options first surfaces the TypeError or
    // RangeError Intl.DateTimeFormat raises for invalid ones.
    const read = readDateTimeFormatOptions(options);
    checkFormatterArguments("DateTimeFormat", locale, read);
    const resolved = plainDateFormatOptions(read);
    if (resolved === null) {
      return [];
    }
    const epochMilliseconds =
      valueParsed.toZonedDateTime("UTC").epochMilliseconds;
    return cachedFormatter("DateTimeFormat", locale, resolved)
      .formatToParts(epochMilliseconds)
      .map((p) => ({ type: p.type, value: p.value }));
  } catch {
    return [];
  }
}
