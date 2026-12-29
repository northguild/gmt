import { Temporal } from "../../internal/temporal";
import { plainDateTimeOf } from "../../internal/inputChecks";
import { cachedFormatter } from "../../internal/formatterCache";
// fallow-ignore-file code-duplication -- cross-family Temporal type clone, by design (rule 5)
import { joinDateTimeConnector, normalizeDateTime } from "../../internal";
import { plainTimeStyle } from "../../internal/plainFormatOptions";
import type { CalendarOptions } from "../../types";
import { stringOptionOrDefault } from "../../internal/typedOptions";
import { isOptionsObject } from "../../internal/isObject";

/**
 * Options for `formatCalendar`: the date-time the value is compared with, and the style of the
 * time-of-day half.
 */
export interface FormatCalendarOptions extends CalendarOptions {
  /**
   * The length of the time-of-day part, as the `timeStyle` of `Intl.DateTimeFormat`. "long" and
   * "full" are not offered: they differ from "medium" only by a `timeZoneName`, and a plain value
   * has no zone. Passed anyway (from untyped code), they format as "medium" — Temporal's
   * PlainDateTime format drops `timeZoneName` (AdjustDateTimeStyleFormat).
   *
   * @defaultValue `"short"`
   */
  timeStyle?: "short" | "medium";
}

// GMT's own rule, not a standard's: the relative day label is kept for distances
// under one week (up to 6 calendar days either way). From 7 days out the phrase
// is an absolute date, which is easier to place than a day count.
const ABS_DAY_THRESHOLD = 6;

/**
 * Format a plain date-time as a relative day label plus time-of-day, e.g.
 * "Tomorrow at 2:30 PM". The `formatRelativeDateTime` family does not
 * cover this: it renders "in 1 day", an elapsed-time phrase, not a day
 * label + clock time.
 *
 * - Within `±6` days of `reference` (default: now), renders `<day label>`
 *   joined to the localized time using the locale's own connector — never a
 *   hardcoded "at". The day label comes from `Intl.RelativeTimeFormat`
 *   (`numeric: "auto"`), so it reads "Today"/"Tomorrow"/"Yesterday" near
 *   the boundary and "in N days"/"N days ago" further out, all locale-native.
 * - Output is normalized: dash separators become ASCII "-" (unspaced between digits, spaced
 *   otherwise), no-break, narrow and thin spaces become U+0020, and bidi marks are removed.
 * - Beyond `±6` days, falls back to an absolute `dateStyle: "long"` +
 *   `timeStyle` string with no relative wording. The one-week limit is
 *   GMT's own rule, not a standard's: from 7 days out a date is easier to
 *   place than a day count.
 * - The connector between the day label and the time is read from CLDR's
 *   own combined date+time pattern for the locale (see
 *   `internal/joinDateTimeConnector.ts`), not hardcoded — this is what lets
 *   `formatCalendar` avoid the i18n objection that excludes a token
 *   formatter.
 * - The time never carries a zone name: a plain value has none.
 * - Use `formatCalendar` for user-facing schedules ("Tomorrow at 2:30 PM");
 *   use `formatRelativeDateTime` for elapsed-time displays ("in 1 day").
 * - `options` must be an object or omitted: `null` or any other primitive returns `""`, as
 *   Temporal's GetOptionsObject rejects it.
 * - A `chinese` or `dangi` date prints GMT's fields (Intl era/monthCode §1.1 Table 1), in the
 *   runtime's own words: each date part's text is the runtime's name for that field. The weekday
 *   and the time of day come from the real date.
 *   It returns `""` when the host cannot write any date of that year (far from today, the
 *   host's ICU4C throws for some dates from about +069272 and for most from about +070784).
 *
 * @param value ISO PlainDateTime string to format
 * @param locale optional: BCP 47 locale tag, or a preference list of tags (ECMA-402)
 * @param options What the value is compared with and how the time is written
 * @returns the formatted calendar string, or "" on invalid input
 *
 * @example formatCalendar("2026-03-16T14:30:00", "en-GB", { reference: "2026-03-15T09:00:00" }) // "tomorrow at 14:30"
 * @example formatCalendar("2026-03-08T14:30:00", "pt-BR", { reference: "2026-03-15T09:00:00" }) // "8 de março de 2026 às 14:30" (7 days out — beyond the threshold, absolute fallback)
 * @example formatCalendar("not-a-date") // ""
 * @example formatCalendar("2024-03-16T14:30:00", ["fr-FR", "en-US"], { reference: "2024-03-15T09:00:00" }) // "demain à 14:30"
 * @example formatCalendar("2024-03-12T10:00:00", "zh-CN", null as never) // "" (null options)
 */
export function formatCalendar(
  value: string,
  locale?: string | string[],
  options: FormatCalendarOptions = {},
): string {
  try {
    // Temporal GetOptionsObject: options must be an object or omitted; null and other primitives are
    // invalid input.
    if (!isOptionsObject(options)) return "";
    const target = plainDateTimeOf(value);
    if (target === null) return "";
    // Each option is read once (GetOption).
    const referenceOption = options.reference;
    const referenceOptionParsed = plainDateTimeOf(referenceOption);
    if (referenceOption !== undefined && referenceOptionParsed === null)
      return "";

    try {
      const reference =
        referenceOptionParsed ?? Temporal.Now.plainDateTimeISO();

      const diffDays = target.toPlainDate().since(reference.toPlainDate()).days;
      // "long"/"full" are outside the type but reachable from JS; their zone
      // name would describe the UTC anchor, not the value. Temporal's
      // PlainDateTime format drops timeZoneName (AdjustDateTimeStyleFormat).
      // The option is read once and must be a primitive string: a wrapped
      // value such as `new String("long")` throws and is invalid input.
      const timeStyle = plainTimeStyle(
        stringOptionOrDefault(options.timeStyle, "short"),
      );

      // Plain values carry no timezone. UTC is an arbitrary but stable anchor
      // for reusing Intl's part-level formatting — any fixed zone reproduces
      // the same wall-clock fields since there's no real zone to get wrong.
      const epochMilliseconds = target.toZonedDateTime("UTC").epochMilliseconds;

      if (Math.abs(diffDays) > ABS_DAY_THRESHOLD) {
        return normalizeDateTime(
          cachedFormatter("DateTimeFormat", locale, {
            dateStyle: "long",
            timeStyle,
            timeZone: "UTC",
          }).format(epochMilliseconds),
        );
      }

      const dayLabel = cachedFormatter("RelativeTimeFormat", locale, {
        numeric: "auto",
      }).format(diffDays, "day");

      return normalizeDateTime(
        joinDateTimeConnector(
          epochMilliseconds,
          "UTC",
          locale,
          dayLabel,
          timeStyle,
        ),
      );
    } catch {
      return "";
    }
  } catch {
    // Never throws (Core Rule 3): a hostile
    // argument is invalid input, not an exception.
    return "";
  }
}
