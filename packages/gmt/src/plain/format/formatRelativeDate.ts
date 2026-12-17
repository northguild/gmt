import { Temporal } from "../../internal/temporal";
import { plainDateOf } from "../../internal/inputChecks";
import { plainDurationTotal } from "../../internal";
import { formatRelativeAmount } from "../../internal/formatRelativeDuration";
import type { RelativeDateUnit, RelativeTimeFormatOptions } from "../../types";
import { resolveRelativeUnit } from "../../internal/resolveRelativeUnit";
import { isOptionsObject } from "../../internal/isObject";

/**
 * Options for `formatRelativeDate`: the reference date, the display unit, the rounding and the
 * wording.
 */
export interface FormatRelativeDateOptions extends RelativeTimeFormatOptions {
  /**
   * The unit the distance is written in, whatever its size: `"day"`, `"week"`, `"month"` or
   * `"year"`, singular or plural. Any other value returns `""`, a time unit such as `"hour"`
   * included: a date has no time, and Temporal throws RangeError for a unit outside the units of
   * the type. Omitted, the unit is picked from the distance: day under 7 days, week under 28,
   * month under 365 and year beyond.
   *
   * @defaultValue None. The unit is picked from the distance.
   */
  largestUnit?: RelativeDateUnit | `${RelativeDateUnit}s`;
}

// Temporal's date unit group: the units a PlainDate difference may be written in.
const DATE_UNITS = [
  "year",
  "month",
  "week",
  "day",
] as const satisfies readonly RelativeDateUnit[];

const AUTO_UNITS: Array<{ unit: RelativeDateUnit; maxDays: number }> = [
  { unit: "day", maxDays: 7 },
  { unit: "week", maxDays: 28 },
  { unit: "month", maxDays: 365 },
  { unit: "year", maxDays: Infinity },
];

/**
 * Format the relative time between a plain date and a reference date.
 *
 * - Auto-picks the display unit (day/week/month/year) based on the distance, unless
 *   `largestUnit` forces one.
 * - `largestUnit` is one of those four units, singular or plural. Any other value returns `""`.
 * - `options` must be an object or omitted: `null` or any other primitive returns `""`, as
 *   Temporal's GetOptionsObject rejects it.
 * - Works for a `value` and `reference` anywhere in the date range, `-271821-04-19` to
 *   `+275760-09-13`, in either order, in every unit.
 *
 * @param value ISO date string to format
 * @param locale optional: BCP 47 locale tag, or a preference list of tags (ECMA-402)
 * @param options How the distance is measured, rounded and worded
 * @returns the formatted relative-time string, or "" on invalid input
 *
 * @example formatRelativeDate("2026-01-15", "pt-BR", { reference: "2026-04-15" }) // "há 3 meses"
 * @example formatRelativeDate("2026-03-01", "en-GB", { reference: "2026-03-11", largestUnit: "week", roundingMethod: "floor" }) // "2 weeks ago" (−1.43 weeks floors to −2; the default rounds to "last week")
 * @example formatRelativeDate("+275760-09-12", "en-GB", { reference: "+275760-09-13", largestUnit: "year" }) // "this year" (at the end of the range)
 * @example formatRelativeDate("not-a-date") // ""
 * @example formatRelativeDate("2024-01-15", ["fr-FR", "en-US"], { reference: "2024-03-15" }) // "il y a 2 mois"
 * @example formatRelativeDate("2024-03-12", "ar-EG", null as never) // "" (null options)
 */
export function formatRelativeDate(
  value: string,
  locale?: string | string[],
  options: FormatRelativeDateOptions = {},
): string {
  try {
    // Temporal GetOptionsObject: options must be an object or omitted; null and other primitives are
    // invalid input.
    if (!isOptionsObject(options)) return "";
    const target = plainDateOf(value);
    if (target === null) return "";
    // Each option is read once (GetOption).
    const referenceOption = options.reference;
    const referenceOptionParsed = plainDateOf(referenceOption);
    if (referenceOption !== undefined && referenceOptionParsed === null)
      return "";

    try {
      const forcedUnit = resolveRelativeUnit(options.largestUnit, DATE_UNITS);
      const roundingMethod = options.roundingMethod;
      const reference = referenceOptionParsed ?? Temporal.Now.plainDateISO();

      const diff = target.since(reference);
      const absDays = Math.abs(diff.total("day"));

      const unit =
        forcedUnit === undefined
          ? (AUTO_UNITS.find((t) => absDays < t.maxDays)?.unit ?? "year")
          : forcedUnit;

      let total: number;
      try {
        total = diff.total({ unit });
      } catch {
        // month/year are calendrical and need a relativeTo anchor
        total = plainDurationTotal(reference, diff, unit);
      }
      // Outside the retry: an invalid roundingMethod throws once, straight to the sentinel.
      return formatRelativeAmount(total, unit, locale, options, roundingMethod);
    } catch {
      return "";
    }
  } catch {
    // Never throws (Core Rule 3): a hostile
    // argument is invalid input, not an exception.
    return "";
  }
}
