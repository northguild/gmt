/*
 * GMT computes `chinese` and `dangi` itself, so a date gives the same answer on every machine.
 * `temporal-polyfill` reads these two calendars from the host's `Intl`, which disagrees with
 * native Temporal on some days (fullcalendar/temporal-polyfill#128, closed as intended). Of the
 * calendars Temporal has an id for, these two are the only ones GMT computes itself; the others stay
 * with the polyfill. This folder also holds year and month tables of calendars Temporal has no id
 * for (`internal/computedCalendar/`).
 *
 * - The `chinese` and `dangi` data is the ICU4X year table for 1900-2102 and ICU4X's mean-motion rule
 *   outside it. That is what native Temporal ships, so the weekly canary compares GMT with it
 *   exactly. The Intl era/monthCode proposal (§1.1 Table 1) leaves the years outside its stated ranges to the
 *   implementation.
 * - The engine is always on for the two calendars. There is no probe of the host and no switch,
 *   because a probe would give a different answer on a different machine.
 * - The tables live in core, not behind a data subpath: every plain, zoned, duration and holiday
 *   call on these calendars reads them, as the Hebrew and Indian rules are read.
 * - The module works on ISO dates and epoch days. It never builds a `Temporal.PlainDate` in one of
 *   these calendars and never reads one back from the host.
 * - It ports the calendar core of fullcalendar/temporal-polyfill#132 and nothing of its plumbing.
 *   There is no month-day search either: GMT's month-day and year-month kinds are ISO only.
 *   `formatMonthDay` and `formatYearMonth` force `gregory`, so they never meet these calendars.
 * - Where native Temporal disagrees with the Intl era/monthCode clause (a rounding case in
 *   temporal_rs 0.2.3, nodejs/node#67457), the clause wins.
 */
export { lunisolarDateAdd, lunisolarDateUntil } from "./arithmetic";
export {
  type IsoDate,
  lunisolarDateFromFields,
  type LunisolarDateFields,
  lunisolarFieldsOf,
  type LunisolarFields,
} from "./fields";
export { type Lunisolar, lunisolarYear, type LunisolarYear } from "./yearData";

/** Whether `calendar` is one of the two calendars GMT computes itself (`chinese`, `dangi`). */
export function isLunisolar(calendar: string): calendar is "chinese" | "dangi" {
  return calendar === "chinese" || calendar === "dangi";
}
