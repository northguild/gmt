import { cachedFormatter } from "../../internal/formatterCache";
import type { DateTimeFormatOptions } from "../../types";
import { instantFormatOptions } from "../../internal/instantFormatOptions";
import { readDateTimeFormatOptions } from "../../internal/readDateTimeFormatOptions";
import { zonedDateTimeOf } from "../../internal/zonedWallClock";

/**
 * Return the locale-formatted parts of a ZonedDateTime.
 *
 * - Use the parts instead of a fixed field pattern. A pattern such as UTS #35's `dd/MM/yyyy` fixes
 *   one field order for every locale; ECMA-402's `Intl.DateTimeFormat.prototype.formatToParts`
 *   (§11.3.6; `FormatDateTimeToParts` §11.5.7) returns the fields in the order of the locale's
 *   CLDR date pattern, so the caller controls presentation and the locale keeps control of order.
 * - Each part is `{ type, value }` where `type` can be:
 *   `"era"`, `"year"`, `"relatedYear"`, `"yearName"`, `"month"`, `"day"`, `"weekday"`,
 *   `"hour"`, `"minute"`, `"second"`, `"fractionalSecond"`, `"dayPeriod"`,
 *   `"timeZoneName"`, `"literal"`.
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
 * - With no date/time field and no `dateStyle`/`timeStyle`, year, month, day,
 *   hour, minute and second default to `"numeric"` and `timeZoneName` to
 *   `"short"` unless given (ECMA-402 as amended by Temporal). The parts, joined,
 *   are the text `formatZonedDateTime` returns for the same arguments before its
 *   whitespace normalisation.
 * - A ZonedDateTime is formatted in its own zone: a `timeZone` option returns
 *   `[]`, as `ZonedDateTime#toLocaleString` throws a TypeError for one.
 * - The literal before the day period depends on the runtime. CLDR 42 (ICU 72) put U+202F NARROW
 *   NO-BREAK SPACE there for `en-US`; Node 22 and 24 return it in the parts, and Node 26 returns
 *   an ordinary space (U+0020) instead. Both were checked on those runtimes. The examples show the
 *   Node 22 and 24 form, written as `"\u202f"` so the difference is visible. Treat the two
 *   characters as equal when you compare parts.
 * - Returns `[]` for invalid input.
 * - In an Islamic calendar, some hosts write a date before the Hijra as a negative year in the
 *   one era AH (ICU-23327). There a text that would show the year or the era is refused: the
 *   result is `[]`.
 * - **Compatibility:** before 1.16.0 a call with no field options returned only the date parts, with
 *   no time zone name. Pass `{ year: "numeric", month: "numeric", day: "numeric" }` to keep that output.
 *   Before 1.16.0 a `timeZone` option re-rendered the instant in that zone; `formatUtc` with its
 *   `timeZone` option gives that text.
 * - `options` null returns `[]`, as ECMA-402's CoerceOptionsToObject rejects it (a string or number
 *   options value formats with the defaults, as `Intl.DateTimeFormat` does).
 *
 * @param value zoned ISO 8601 datetime string
 * @param locale optional locale tag (e.g. "en-GB", "ja-JP"), or a preference list of tags (ECMA-402)
 * @param options optional Intl.DateTimeFormatOptions
 * @returns array of `{ type, value }` parts, or `[]` on invalid input
 *
 * @example formatZonedToParts("2024-03-15T14:30:00.000+00:00[Europe/London]", "en-GB") // [{ type: "day", value: "15" }, { type: "literal", value: "/" }, { type: "month", value: "03" }, { type: "literal", value: "/" }, { type: "year", value: "2024" }, { type: "literal", value: ", " }, { type: "hour", value: "14" }, { type: "literal", value: ":" }, { type: "minute", value: "30" }, { type: "literal", value: ":" }, { type: "second", value: "00" }, { type: "literal", value: " " }, { type: "timeZoneName", value: "GMT" }]
 * @example formatZonedToParts("2024-03-15T14:30:00.000+05:30[Asia/Kolkata]", "en-US", { timeZoneName: "longOffset" }) // [{ type: "month", value: "3" }, { type: "literal", value: "/" }, { type: "day", value: "15" }, { type: "literal", value: "/" }, { type: "year", value: "2024" }, { type: "literal", value: ", " }, { type: "hour", value: "2" }, { type: "literal", value: ":" }, { type: "minute", value: "30" }, { type: "literal", value: ":" }, { type: "second", value: "00" }, { type: "literal", value: "\u202f" }, { type: "dayPeriod", value: "PM" }, { type: "literal", value: " " }, { type: "timeZoneName", value: "GMT+05:30" }]
 * @example formatZonedToParts("2024-03-15T14:30:00.000+00:00[Europe/London]", "en-GB", { year: "numeric", month: "numeric", day: "numeric" }) // [{ type: "day", value: "15" }, { type: "literal", value: "/" }, { type: "month", value: "03" }, { type: "literal", value: "/" }, { type: "year", value: "2024" }] — the pre-1.16.0 default
 * @example formatZonedToParts("2024-03-15T14:30:00.000+00:00[Europe/London]", "en-GB", { timeZone: "Asia/Tokyo" }) // [] — a ZonedDateTime keeps its own zone
 * @example formatZonedToParts("invalid", "de-DE") // []
 * @example formatZonedToParts("2024-02-03T14:30:45+01:00[Europe/Paris]", ["fr-FR", "en-US"], { dateStyle: "medium", timeStyle: "short" }) // parts of "3 févr. 2024, 14:30"
 * @example formatZonedToParts("2024-02-03T14:30:00+02:00[Africa/Johannesburg]", "ar-EG", null as never) // [] (null options, as ECMA-402 rejects them)
 */
export function formatZonedToParts(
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
  // ECMA-402 CoerceOptionsToObject: null options throw TypeError, so they are invalid input.
  if (options === null) {
    return [];
  }
  const zonedDateTime = zonedDateTimeOf(value);
  if (zonedDateTime === null) {
    return [];
  }

  try {
    // Intl.DateTimeFormat cannot format a Temporal.ZonedDateTime directly —
    // pass its instant (epochMilliseconds) and its own IANA zone as the
    // formatter's timeZone, with the options ZonedDateTime#toLocaleString
    // resolves to (GetDateTimeFormat ~any~, ~zoned-date-time~, ~all~).
    const resolved = instantFormatOptions(
      readDateTimeFormatOptions(options),
      zonedDateTime.timeZoneId,
      "zoned-date-time",
    );
    if (resolved === null) {
      return [];
    }
    return cachedFormatter("DateTimeFormat", locale, resolved)
      .formatToParts(zonedDateTime.epochMilliseconds)
      .map((p) => ({ type: p.type, value: p.value }));
  } catch {
    return [];
  }
}
