import { easterEpochDay } from "../../internal/easter";
import { isoDateString } from "../../internal/epochDay";
import type { EasterComputus } from "../../types/holiday-rule";

/**
 * Easter Sunday of a year as an ISO date.
 *
 * - Churches use one of two reckonings, so name one: `"gregory"` or `"julian"`. The result is an
 *   ISO date either way.
 * - `"gregory"` is the Gregorian computus (Meeus, *Astronomical Algorithms*, ch. 8), applied
 *   proleptically before 1583, because Temporal dates are proleptic Gregorian.
 * - `"julian"` is the Julian computus, with its Julian-calendar date converted to ISO (proleptic
 *   Gregorian). Far from the present its ISO year can differ from `year`: Julian year 33808
 *   gives `"+033809-01-01"`.
 * - Returns `""` when `year` is not an integer, `computus` is neither `"gregory"` nor `"julian"`,
 *   or the date falls outside Temporal's range.
 *
 * @param year integer year; zero and negative years are accepted
 * @param computus which reckoning decides Easter: `"gregory"` or `"julian"`
 * @returns ISO PlainDate string of Easter Sunday, or "" on invalid input
 *
 * @example easterSunday(2024, "gregory") // "2024-03-31"
 * @example easterSunday(2024, "julian") // "2024-05-05"
 * @example easterSunday(2025, "julian") // "2025-04-20" — the two reckonings coincide
 * @example easterSunday(2024.5, "gregory") // ""
 * @example easterSunday(2024, "gregorian" as never) // ""
 */
export function easterSunday(year: number, computus: EasterComputus): string {
  try {
    if (
      !Number.isInteger(year) ||
      (computus !== "gregory" && computus !== "julian")
    ) {
      return "";
    }
    const epochDay = easterEpochDay(year, computus);

    return epochDay === null ? "" : isoDateString(epochDay);
  } catch {
    // Never throws (Core Rule 3): a hostile argument is invalid input, not an exception.
    return "";
  }
}
