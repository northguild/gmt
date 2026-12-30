/**
 * A calendar GMT's calendar functions support, named by its canonical calendar id: the CLDR
 * `common/bcp47/calendar.xml` type that Temporal's `CanonicalizeCalendar` returns, and that
 * RFC 9557's `[u-ca=<id>]` annotation carries.
 *
 * The set is `"iso8601"` plus every row of the Intl Era and Month Code proposal's
 * `table-calendar-types` that GMT supports, which includes `"chinese"` and `"dangi"` (GMT computes
 * those two itself, so every host reads the same dates). Only `"islamic"` and `"islamic-rgsa"` are
 * unsupported.
 *
 * The Intl Era and Month Code proposal (§1.1 Table 1) defines four calendars for a span of years.
 * Outside these years a date is computed by an approximation, and it can differ from an almanac.
 *
 * | Calendar | Years |
 * | --- | --- |
 * | `"chinese"` | 1900 to 2100 |
 * | `"dangi"` | 1900 to 2050 |
 * | `"islamic-umalqura"` | 1300 to 1600 AH |
 * | `"persian"` | 1206 to 1498 AP |
 *
 * - `chinese` and `dangi`: GMT reads ICU4X's year tables for 1900 to 2102 and ICU4X's mean-motion
 *   rule outside them, so every host gets the same date.
 * - `islamic-umalqura`: outside its years the calendar functions give the `islamic-civil` date.
 *   Its months match the calendar printed in Saudi Arabia from 1420 to 1450 AH
 *   (https://webspace.science.uu.nl/~gent0113/islam/ummalqura.htm). In other years a month can
 *   start one or two days from the printed one.
 * - `persian`: the calendar functions use an arithmetic leap-year rule, the same on every host.
 * - Formatting a `persian` or `islamic-umalqura` date with a locale tag uses the runtime's own
 *   calendar data, so outside these years the text can differ between hosts.
 */
export type CalendarSystem =
  | "iso8601"
  | "gregory"
  | "hebrew"
  | "islamic-civil"
  | "islamic-tbla"
  | "islamic-umalqura"
  | "japanese"
  | "buddhist"
  | "roc"
  | "persian"
  | "indian"
  | "ethiopic"
  | "ethioaa"
  | "coptic"
  | "chinese"
  | "dangi";

/**
 * The `CalendarSystem` ids that have eras: all but `"iso8601"`, `"chinese"` and `"dangi"` (Intl
 * Era and Month Code proposal §1.1 Table 1: the lunisolar calendars name no era, and `iso8601` has
 * none).
 */
export type EraCalendarSystem = Exclude<
  CalendarSystem,
  "iso8601" | "chinese" | "dangi"
>;
