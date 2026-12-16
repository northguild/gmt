import { REVISED_JULIAN_CALENDAR } from "../../../internal/computedCalendar/revisedJulian";
import { buildJulianFamilyDateFromEra } from "../../../internal/computedCalendar/julianFamily";

/**
 * Build the ISO 8601 date of a Revised Julian calendar era, era year, month code and day.
 *
 * The Revised Julian calendar (Milanković, adopted 1923; proleptic, years from January 1) has no
 * Temporal or RFC 9557 form, so the date comes back as ISO. It equals the Gregorian calendar from
 * 1600-03-01 to 2800-02-28 and first differs at 2800-02-29.
 *
 * - `era` is `"ce"` or `"bce"`, or the aliases `"ad"` and `"bc"`, lowercase exactly (Intl
 *   era/monthCode Table 2, `gregory`); `"CE"`, `"bce "` and `"gregory"` are `""`.
 * - The year is `eraYear` for `ce` and `ad`, `1 - eraYear` for `bce` and `bc`. `eraYear` is not
 *   range-checked (§4.1.24): `("ce", 0, ...)` is year 0 and `("bce", 0, ...)` is year 1.
 * - `eraYear` and `day` must be integers; `monthCode` is `"M01"` to `"M12"`.
 * - A date that does not exist, or lies outside TC39 `ISODateWithinLimits`, is `""`.
 *
 * @param era "ce", "bce", "ad" or "bc"
 * @param eraYear year within the era
 * @param monthCode "M01" to "M12"
 * @param day day of the month, from 1
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @see buildDateFromJulianCalendarEra for the Julian calendar
 *
 * @example buildDateFromRevisedJulianCalendarEra("ce", 2024, "M12", 25) // "2024-12-25"
 * @example buildDateFromRevisedJulianCalendarEra("bce", 2, "M12", 31) // "0000-01-01"
 * @example buildDateFromRevisedJulianCalendarEra("bce", 1, "M02", 29) // "" (year 0 is not a leap year)
 * @example buildDateFromRevisedJulianCalendarEra("CE", 2024, "M12", 25) // ""
 */
export function buildDateFromRevisedJulianCalendarEra(
  era: string,
  eraYear: number,
  monthCode: string,
  day: number,
): string {
  try {
    return buildJulianFamilyDateFromEra(
      REVISED_JULIAN_CALENDAR,
      era,
      eraYear,
      monthCode,
      day,
    );
  } catch {
    return "";
  }
}
