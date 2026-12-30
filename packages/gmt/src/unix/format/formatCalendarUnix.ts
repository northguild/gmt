import { formatCalendarInstants } from "../../internal/formatCalendarDays";
import { normalizeTimeZone } from "../../internal/normalizeTimeZone";
import {
  resolveUnixEpochUnit,
  unixEpochToInstant,
} from "../../internal/unixEpochValue";
import { resolveUnixFormatReference } from "../../internal/unixFormatReference";
import type { UnixUnit } from "../validate/isValidUnixUnit";
import { stringOptionOrDefault } from "../../internal/typedOptions";
import { isOptionsObject } from "../../internal/isObject";

/**
 * Options for `formatCalendarUnix`. Like `formatCalendar`, it takes a `reference` and a `timeStyle`
 * (here also `"full"`); it adds `epochUnit` and `timeZone` for the unix domain.
 *
 * @example
 * import { FormatCalendarUnixOptions } from "@northguild/gmt/unix";
 * const opts: FormatCalendarUnixOptions = { timeZone: "Asia/Tokyo" };
 */
export interface FormatCalendarUnixOptions {
  /**
   * The instant the day label is measured from, as a UTC ISO string, or an epoch in `epochUnit`
   * given as a safe integer or a digit string. Any other value returns `""`.
   *
   * @defaultValue The current instant.
   */
  reference?: string | number;
  /**
   * The unit `value` and a numeric `reference` are counted in: `"seconds"` or `"milliseconds"`,
   * singular or plural. Any other value returns `""`.
   *
   * @defaultValue `"milliseconds"`
   */
  epochUnit?: UnixUnit;
  /**
   * The time zone used for both the calendar-day comparison and the rendered clock time: an IANA
   * name, a UTC offset to the minute (what `isValidTimeZone` accepts), or `"local"` for the system
   * time zone. An unknown zone returns `""`, as ECMA-402 throws RangeError for it.
   *
   * @defaultValue `"UTC"`
   */
  timeZone?: string;
  /**
   * The length of the time-of-day part, as the `timeStyle` of `Intl.DateTimeFormat`. `"short"`
   * writes hours and minutes, `"medium"` adds seconds, `"long"` adds the locale's short zone
   * name ("BST" in en-GB, "GMT+1" in en-US) and `"full"` the long one ("British Summer Time" in
   * English). Any other value returns `""`.
   *
   * @defaultValue `"short"`
   */
  timeStyle?: "short" | "medium" | "long" | "full";
}

/**
 * Format a unix epoch value as a relative day label plus time-of-day, e.g.
 * "tomorrow at 14:30" — the unix counterpart of `formatCalendar`. See
 * that function's JSDoc for the day-label/threshold/connector design; this
 * variant compares calendar days and renders the clock time in `timeZone`.
 *
 * - `value` and a numeric `reference` are safe integers or strings of optionally negative ASCII
 *   digits; anything else returns `""`.
 * - `options` must be an object or omitted: `null` returns `""`, as Temporal's GetOptionsObject
 *   rejects it.
 * - An offset with seconds (`-00:44:30`) returns `""`. `Intl.DateTimeFormat` takes a time zone
 *   identifier only: constructing one with an offset that has seconds throws (ECMA-402, the
 *   `DateTimeFormat` construction step "If parseResult contains more than one MinuteSecond Parse
 *   Node, throw a RangeError exception"). Pass the IANA name.
 * - A `chinese` or `dangi` date prints GMT's fields (Intl era/monthCode §1.1 Table 1), in the
 *   runtime's own words: each date part's text is the runtime's name for that field. The weekday
 *   and the time of day come from the real date.
 *   It returns `""` when the host cannot write any date of that year (far from today, the
 *   host's ICU4C throws for some dates from about +069272 and for most from about +070784).
 *
 * @param value unix epoch (string or number, per `epochUnit`) to format
 * @param locale optional: BCP 47 locale tag, or a preference list of tags (ECMA-402)
 * @param options optional: the reference instant, how epochs are read, the zone and the width of the time
 * @returns the formatted calendar string, or "" on invalid input
 *
 * @example formatCalendarUnix(1710685845000, "ja-JP", { epochUnit: "milliseconds", timeZone: "Asia/Tokyo" }) // day label + time relative to "now", or the absolute fallback beyond the ±6-day threshold
 * @example formatCalendarUnix(1710772200000, "en-GB", { reference: 1710685000000, timeZone: "UTC" }) // "tomorrow at 14:30"
 * @example formatCalendarUnix("1710772200", "de-DE", { reference: "1710685000", epochUnit: "second" }) // "morgen um 14:30"
 * @example formatCalendarUnix(1710772200000, "fr-FR", { reference: 1710685000000, timeZone: "Australia/Sidney" }) // "" (unknown zone)
 * @example formatCalendarUnix(1710772200000, "hi-IN", null as never) // ""
 * @example formatCalendarUnix("not-a-number") // ""
 * @example formatCalendarUnix(1710613800000, ["fr-FR", "en-US"], { reference: 1710507600000 }) // "demain à 18:30"
 */
export function formatCalendarUnix(
  value: string | number,
  locale?: string | string[],
  options: FormatCalendarUnixOptions = {},
): string {
  try {
    // Temporal GetOptionsObject: undefined is defaults (the parameter default); anything else that is
    // not an object, including null, is a TypeError.
    if (!isOptionsObject(options)) return "";
    const epochUnit = resolveUnixEpochUnit(options.epochUnit);
    if (epochUnit === null) return "";
    const timeZone = normalizeTimeZone(options.timeZone);
    if (!timeZone) return "";

    const target = unixEpochToInstant(value, epochUnit);
    if (target === null) return "";

    const reference = resolveUnixFormatReference(options.reference, epochUnit);
    if (reference === null) return "";

    try {
      return formatCalendarInstants(
        target,
        reference,
        timeZone,
        locale,
        stringOptionOrDefault(options.timeStyle, "short"),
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
