import { type IsoDate, type Lunisolar } from "../lunisolar";
import { Temporal } from "../temporal";

/**
 * The ISO calendar fields of `date`, read from its `iso8601` view. `withCalendar("iso8601")` and
 * the ISO getters read no non-ISO calendar, so a `chinese` or `dangi` date never reaches the
 * polyfill's (or a host's) calendar data (runtime-workarounds step 4, the `chinese`/`dangi`
 * exception).
 */
export function isoDateOf(date: Temporal.PlainDate): IsoDate {
  const iso = date.withCalendar("iso8601");
  return { year: iso.year, month: iso.month, day: iso.day };
}

/** The PlainDate in `calendar` for an ISO date: built in ISO, then `withCalendar`. */
export function plainDateOfIso(
  iso: IsoDate,
  calendar: Lunisolar,
): Temporal.PlainDate {
  return Temporal.PlainDate.from({
    year: iso.year,
    month: iso.month,
    day: iso.day,
  }).withCalendar(calendar);
}
