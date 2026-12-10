/**
 * A calendar GMT's calendar functions support, named by its canonical calendar id: the CLDR
 * `common/bcp47/calendar.xml` type that Temporal's `CanonicalizeCalendar` returns, and that
 * RFC 9557's `[u-ca=<id>]` annotation carries.
 *
 * The set is `"iso8601"` plus every row of the Intl Era and Month Code proposal's
 * `table-calendar-types` that GMT supports, which includes `"chinese"` and `"dangi"` (GMT computes
 * those two itself, so every host reads the same dates). Only `"islamic"` and `"islamic-rgsa"` are
 * unsupported.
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
