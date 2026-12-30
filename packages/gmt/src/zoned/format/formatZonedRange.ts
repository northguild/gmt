import { cachedFormatter } from "../../internal/formatterCache";
import { normalizeRangeText } from "../../internal";
import { zonedDateTimeOf } from "../../internal/zonedWallClock";
import { instantFormatOptions } from "../../internal/instantFormatOptions";
import type { DateTimeFormatOptions } from "../../types";
import { readDateTimeFormatOptions } from "../../internal/readDateTimeFormatOptions";
import { timeZoneEquals } from "../../internal/temporalCompat";
import {
  ensureRangeHooks,
  formatRangeChecked,
} from "../../internal/rangeRepairs";
import { rangeFieldsText } from "../../internal/rangeFields";
import {
  isDateRepaired,
  keepingDayPeriods,
  rangeWithRepairedDayPeriods,
  rangeWithRepairedParts,
} from "../../internal/rangeDayPeriods";
import { lacksDate, rangeFromDatedSingles } from "../../internal/rangeSingles";
import {
  lacksZoneName,
  rangeWithRepairedZoneNames,
  requestedZoneStyle,
} from "../../internal/rangeZoneStyle";
import {
  isRangeDayPeriodCompatNeeded,
  isRangeZoneNameCompatNeeded,
} from "../../internal/temporalCompat";

/**
 * The text of a zoned range, before it is normalised: the engine's range, repaired for a zone name
 * (D16), a day period (D17) or a field the range pattern drops, repeats or garbles (D29).
 *
 * @param locale the locale or locale list
 * @param formatOptions the Instant-format options, zone already set
 * @param ms1 the start in epoch milliseconds
 * @param ms2 the end in epoch milliseconds
 * @returns the range text, or `""` when there is none
 */
function zonedRangeText(
  locale: string | string[] | undefined,
  formatOptions: Intl.DateTimeFormatOptions,
  ms1: number,
  ms2: number,
): string {
  ensureRangeHooks();
  // ICU-20548 (D16): an affected engine cuts a requested zone name width in a range. D17: an
  // affected engine writes AM/PM for a flexible `dayPeriod` next to a zone name. Both are
  // dormant elsewhere, and for no `timeZoneName` or `short` (D16), which the engine keeps. An
  // explicit hour cycle needs no exemption: the repair gives the single format's own value, so
  // it changes nothing on a range that is already right.
  const style = requestedZoneStyle(formatOptions);
  const zoneNames = style !== undefined && isRangeZoneNameCompatNeeded(style);
  const dayPeriods =
    style !== undefined &&
    formatOptions.dayPeriod !== undefined &&
    isRangeDayPeriodCompatNeeded();
  let out: string | null;
  // D29: a range whose pattern drops, repeats or garbles a field is written from the two single
  // texts, which already carry the requested zone names and day periods. The parts repairs
  // below read the engine's own range parts, so they never see this text.
  const want = cachedFormatter("DateTimeFormat", locale, formatOptions);
  const fields = rangeFieldsText(want, formatOptions, ms1, ms2);
  // The two single texts already hold every field, each day period included.
  if (fields !== null) {
    out = fields;
  } else if (dayPeriods) {
    out = isDateRepaired(locale, formatOptions, ms1, ms2)
      ? rangeWithRepairedDayPeriods(locale, formatOptions, ms1, ms2)
      : rangeWithRepairedParts(locale, formatOptions, ms1, ms2, {
          zoneNames,
          dayPeriods,
        });
  } else if (zoneNames) {
    out = rangeWithRepairedZoneNames(locale, formatOptions, ms1, ms2);
  } else {
    out = formatRangeChecked(want, formatOptions, ms1, ms2);
  }
  // A range the year check cannot read is written from its two single dates, not left blank, and so
  // is one with a single zone name for two ends that have different ones.
  if (!out || (style !== undefined && lacksZoneName(out, want, ms1, ms2))) {
    return rangeFromDatedSingles(locale, formatOptions, ms1, ms2);
  }
  const text =
    fields === null
      ? keepingDayPeriods(out, locale, formatOptions, ms1, ms2)
      : out;
  // An engine that joins two single texts leaves out the date that tells two days apart.
  return lacksDate(text, want, formatOptions, ms1, ms2)
    ? rangeFromDatedSingles(locale, formatOptions, ms1, ms2)
    : text;
}

/**
 * Format a zoned datetime range using the Temporal Intl.DateTimeFormat formatRange API.
 *
 * - Both datetimes must have the same time zone: identifiers of one zone count as the same
 *   (`UTC` and `Etc/UTC` on every host; an IANA link such as `Europe/Kiev` and `Europe/Kyiv` where
 *   the host resolves it, which Safari 27 without `Temporal` does not).
 * - Formats both instants as Temporal's ECMA-402 Instant format does, through the runtime's
 *   `Intl.DateTimeFormat#formatRange` in the endpoints' zone: the requested fields and widths are
 *   kept, and with no date or time field (`era` alone included) the date and time are the
 *   defaults.
 * - The requested `timeZoneName` style is kept, also on engines whose ICU drops it from ranges
 *   (ICU-20548), and a flexible `dayPeriod` next to a zone name stays "in the morning" on engines
 *   that write AM/PM in ranges.
 * - On a day the clocks change, each end is written with its own zone name where the engine's range
 *   has room for one: `"1:30 AM GMT+1 - 3:00 AM GMT"`, not `"1:30 - 3:00 AM GMT"`.
 * - Returns "" for invalid input, mismatched timezones, or a `timeZone` option (a ZonedDateTime
 *   keeps its own zone).
 * - In an Islamic calendar, some hosts write a date before the Hijra as a negative year in the
 *   one era AH (ICU-23327). There a text that would show the year or the era is refused: the
 *   result is `""`.
 * - **Compatibility:** before 1.21.0 on V8 and JSC, `long`, `longGeneric` and the offset zone names
 *   came out short or missing in ranges, and on Firefox a `dayPeriod` with a `timeZoneName` came out
 *   as AM or PM. Before 1.16.0 some locales lost a requested width (zh-CN with
 *   `{ year: "numeric", month: "long" }` gave `"2024/2"`), `era` alone dropped the time, and a
 *   `timeZone` option was silently overridden by the endpoints' zone. Pass the fields the old text
 *   showed to keep it, and drop the `timeZone` option to keep the endpoints' zone.
 * - Output is normalized: dash separators become ASCII "-" (unspaced between digits, spaced
 *   otherwise), no-break, narrow and thin spaces become U+0020, and bidi marks are removed. In a right-to-left locale the
 *   dash is also spaced between digits 0-9, or the page would show the range backwards.
 * - `options` null returns `""`, as ECMA-402's CoerceOptionsToObject rejects it (a string or number
 *   options value formats with the defaults, as `Intl.DateTimeFormat` does).
 * - A `chinese` or `dangi` date prints GMT's fields (Intl era/monthCode §1.1 Table 1), in the
 *   runtime's own words: each date part's text is the runtime's name for that field. The weekday
 *   and the time of day come from the real date.
 *   It returns `""` when the host cannot write any date of that year (far from today, the
 *   host's ICU4C throws for some dates from about +069272 and for most from about +070784).
 *
 * @param from zoned ISO 8601 datetime string (range start)
 * @param to zoned ISO 8601 datetime string (range end)
 * @param locale optional locale tag, or a preference list of tags (ECMA-402)
 * @param options optional Intl.DateTimeFormatOptions
 * @returns localized range string or "" when invalid
 *
 * @example formatZonedRange("2024-02-29T12:00:00.000+00:00[UTC]", "2024-02-29T14:00:00.000+00:00[UTC]", "de-DE", { dateStyle: "long", timeStyle: "short" }) // "29. Februar 2024, 12:00-14:00 Uhr"
 * @example formatZonedRange("2024-02-29T12:00:00.000+00:00[UTC]", "2024-02-29T14:00:00.000+00:00[UTC]", "en-GB", { dateStyle: "short", timeStyle: "short" }) // "29/02/2024, 12:00-14:00"
 * @example formatZonedRange("2024-02-03T14:30:45+08:00[Asia/Shanghai]", "2024-02-03T15:30:45+08:00[Asia/Shanghai]", "zh-CN", { year: "numeric", month: "long" }) // "2024年2月"
 * @example formatZonedRange("2024-02-03T14:30:45+00:00[Europe/London]", "2024-02-03T15:30:45+00:00[Europe/London]", "en-GB", { era: "long" }) // "03/02/2024 Anno Domini, 14:30:45 - 15:30:45"
 * @example formatZonedRange("2024-02-29T10:00:00+09:00[Asia/Tokyo]", "2024-02-29T12:00:00+09:00[Asia/Tokyo]", "ja-JP", { hour: "numeric", timeZone: "UTC" }) // "" — a ZonedDateTime keeps its own zone
 * @example formatZonedRange("2024-02-29T10:00:00+00:00[Europe/London]", "2024-02-29T12:00:00+00:00[Europe/London]", "en-GB", { hour: "numeric", minute: "numeric", timeZoneName: "short" }) // "10:00-12:00 GMT" — the pre-1.16.0 text
 * @example formatZonedRange("2024-02-29T10:00:00-05:00[America/New_York]", "2024-02-29T12:00:00-05:00[America/New_York]", "en-US", { hour: "numeric", minute: "numeric", timeZoneName: "long" }) // "10:00 AM - 12:00 PM Eastern Standard Time"
 * @example formatZonedRange("2026-10-25T01:30:00+01:00[Europe/London]", "2026-10-25T03:00:00+00:00[Europe/London]", "en-US", { hour: "numeric", minute: "numeric", timeZoneName: "short" }) // "1:30 AM GMT+1 - 3:00 AM GMT" (the clocks changed in between)
 * @example formatZonedRange("invalid", "2024-02-29T14:00:00.000+00:00[UTC]", "fr-FR") // "" (invalid input)
 * @example formatZonedRange("2024-02-03T14:30:45+01:00[Europe/Paris]", "2024-02-03T16:46:15+01:00[Europe/Paris]", ["fr-FR", "en-US"], { dateStyle: "short", timeStyle: "short" }) // "03/02/2024, 14:30 - 16:46"
 * @example formatZonedRange("2024-02-03T14:30:00-03:00[America/Sao_Paulo]", "2024-02-05T17:00:00-03:00[America/Sao_Paulo]", "pt-BR", null as never) // "" (null options, as ECMA-402 rejects them)
 * @example formatZonedRange("2024-02-03T14:30:45+02:00[Asia/Jerusalem]", "2024-02-03T16:46:15+02:00[Asia/Jerusalem]", "he-IL", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) // "14:30 - 16:46" (right-to-left locale)
 */
export function formatZonedRange(
  from: string,
  to: string,
  locale?: string | string[],
  options?: DateTimeFormatOptions,
): string {
  try {
    // ECMA-402 CoerceOptionsToObject: null options throw TypeError, so they are invalid input.
    if (options === null) {
      return "";
    }
    const zdt1 = zonedDateTimeOf(from);
    const zdt2 = zonedDateTimeOf(to);
    if (zdt1 === null || zdt2 === null) {
      return "";
    }

    if (!timeZoneEquals(zdt1, zdt2)) {
      return "";
    }

    // Both instants are formatted in the endpoints' own zone with the options
    // an Instant format resolves to (GetDateTimeFormat ~any~, ~all~, ~all~), so
    // the requested fields and widths are kept. A `timeZone` option is rejected
    // rather than silently overridden.
    const formatOptions = instantFormatOptions(
      readDateTimeFormatOptions(options),
      zdt1.timeZoneId,
      "all",
    );
    if (formatOptions === null) {
      return "";
    }

    try {
      const ms1 = zdt1.epochMilliseconds;
      const ms2 = zdt2.epochMilliseconds;
      const out = zonedRangeText(locale, formatOptions, ms1, ms2);
      return normalizeRangeText(
        out,
        cachedFormatter("DateTimeFormat", locale, formatOptions),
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
