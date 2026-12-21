import { birthOfTheBabEpochDay } from "../../../internal/bahaiHolyDays";
import { isoDateString } from "../../../internal/epochDay";

/**
 * The Birth of the Báb in a Badíʿ year as an ISO date: the first day after the eighth new moon
 * after Naw-Rúz, judged at Tehran (Universal House of Justice, message of 10 July 2014).
 *
 * - The observance starts at sunset on the evening before the returned date and ends at sunset on
 *   it, as in `convertDateToBahaiCalendar`.
 * - The Baháʼí World Centre has published the dates of 172 to 221 BE, and this function gives all
 *   50. From 222 BE the dates are computed by the same rule and not yet published. A date far ahead
 *   also depends on how the Earth's rotation changes: the new moon of 333 BE falls 1.3 minutes
 *   after sunset.
 * - To close a business calendar on the day, put the result in the `dates` of a
 *   `{ kind: "dates" }` rule for `holidayDates` or `buildBusinessCalendar`.
 * - Returns `""` when `year` is not an integer from 172 to 361. Before 172 BE the communities of
 *   the East and the West kept different dates.
 * - Never throws. Cost: fixed, at most four new moons and two sunsets once the year's start is
 *   known.
 *
 * @param year Badíʿ year (BE), 172 to 361
 * @returns ISO PlainDate string on which the holy day ends at sunset, or "" on invalid input
 *
 * @example birthOfTheBab(183) // "2026-11-10"
 * @example birthOfTheBab(172) // "2015-11-13"
 * @example birthOfTheBab(222) // "2065-10-30" (computed, not yet published)
 * @example birthOfTheBab(171) // ""
 * @example birthOfTheBab(183.5) // ""
 */
export function birthOfTheBab(year: number): string {
  try {
    return isoDateString(birthOfTheBabEpochDay(year));
  } catch {
    return "";
  }
}
