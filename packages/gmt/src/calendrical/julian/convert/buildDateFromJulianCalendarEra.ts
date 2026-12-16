import { JULIAN_CALENDAR } from "../../../internal/computedCalendar/julian";
import { buildJulianFamilyDateFromEra } from "../../../internal/computedCalendar/julianFamily";

/**
 * Build the ISO 8601 date of a Julian calendar era, era year, month code and day.
 *
 * Julian dates matter for fixed feasts, historical records and astronomy before 1582, and
 * no Temporal or RFC 9557 form exists for them, so the date comes back as ISO.
 *
 * - `era` is `"ce"` or `"bce"`, or the aliases `"ad"` and `"bc"`, lowercase exactly (Intl
 *   era/monthCode Table 2, `gregory`); `"CE"`, `"bce "` and `"gregory"` are `""`.
 * - The year is `eraYear` for `ce` and `ad`, `1 - eraYear` for `bce` and `bc`. `eraYear` is not
 *   range-checked (§4.1.24): `("ce", 0, ...)` is year 0 and `("bce", 0, ...)` is year 1.
 * - `eraYear` and `day` must be integers; `monthCode` is `"M01"` to `"M12"`.
 * - A date that does not exist, or lies outside TC39 `ISODateWithinLimits`, is `""`.
 * - The Julian calendar is not the Julian Date; see `toJulianDate` for the day count.
 *
 * @param era "ce", "bce", "ad" or "bc"
 * @param eraYear year within the era
 * @param monthCode "M01" to "M12"
 * @param day day of the month, from 1
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromJulianCalendarEra("ce", 2023, "M12", 25) // "2024-01-07"
 * @example buildDateFromJulianCalendarEra("bce", 1, "M12", 31) // "0000-12-29"
 * @example buildDateFromJulianCalendarEra("bce", 4713, "M01", 1) // "-004713-11-24"
 * @example buildDateFromJulianCalendarEra("bce", 2, "M02", 29) // "" (2 BCE is not a leap year)
 * @example buildDateFromJulianCalendarEra("CE", 2023, "M12", 25) // ""
 */
export function buildDateFromJulianCalendarEra(
  era: string,
  eraYear: number,
  monthCode: string,
  day: number,
): string {
  try {
    return buildJulianFamilyDateFromEra(
      JULIAN_CALENDAR,
      era,
      eraYear,
      monthCode,
      day,
    );
  } catch {
    return "";
  }
}
