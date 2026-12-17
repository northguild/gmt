import { dateIntervalOf } from "../../internal/intervalChecks";
import { isDateUnitName } from "../../internal/unitNames";
import { Temporal } from "../../internal/temporal";
import {
  parseCalendarDatePairForArithmetic,
  plainDurationTotal,
  resolveDateTimeUnit,
} from "../../internal";
import {
  type CalendarDateUnit,
  calendarDateUntil,
} from "../../internal/temporalCompat";

/**
 * Return the exact length of a date interval in `unit`, as a real (possibly fractional) number.
 *
 * - Distinct from `intervalCountDate`, which counts calendar `unit` boundaries *crossed* rather
 *   than measuring exact duration — see `intervalCountDate`'s JSDoc for the canonical
 *   11:59pm→12:01am example of the two diverging. `intervalLengthDate` answers "how long is
 *   this interval", `intervalCountDate` answers "how many boundaries does it touch".
 * - Uses `Temporal.Duration.prototype.total` semantics, which resolve calendar units (month, year)
 *   against the interval's own start so a partial month is expressed as a true fraction rather
 *   than truncated (non-ISO calendars follow the same TC39 NudgeToCalendarUnit steps over
 *   calendar-correct arithmetic).
 * - Measures every date of the range, `-271821-04-19` to `+275760-09-13`. Day and week lengths are
 *   numbers in every calendar. A month or year length is a number at both ends of the range in
 *   the Gregorian-structured calendars (`iso8601`, `gregory`, `buddhist`, `roc`, `japanese`); in
 *   any other calendar (`hebrew`, `chinese`, …) a month or year length is `null` when the date
 *   one more whole month or year counted from `start` falls after `+275760-09-13` and the interval
 *   is not an exact number of those units, because that boundary cannot be built.
 * - Returns `0` for a zero-length interval (`start === end`).
 * - Returns `null` on invalid input (unparseable start/end, `start > end`, unsupported unit,
 *   or a unit that has no effect on `PlainDate`, e.g. `"hours"`).
 * - Accepts RFC 9557 calendar-annotated PlainDate strings — E5 (issue #78). When `start` and `end`
 *   carry the *same* calendar tag, the length is measured in that calendar; when they name
 *   different calendars the result is `null` — same calendar rule as `intervalCountDate` (TC39
 *   `CalendarEquals`; before 1.16.0 measured in ISO).
 * - Compatibility: since 1.16.0 calendar strings are RFC 9557 (ISO digits, `[u-ca=<id>]`, canonical
 *   calendar ids); see `isValidCalendarDate`.
 *
 * @param start ISO PlainDate string for the interval start, optionally calendar-annotated
 * @param end ISO PlainDate string for the interval end, optionally calendar-annotated
 * @param unit unit string — `"year" | "month" | "week" | "day"` (time units return null)
 * @returns exact length of the interval expressed in `unit`, or null on invalid input
 *
 * @example intervalLengthDate("2024-01-01", "2024-01-03", "day") // 2
 * @example intervalLengthDate("2024-01-01", "2024-01-16", "day") // 15
 * @example intervalLengthDate("2024-01-01", "2024-01-16", "month") // 0.4838709677419355 (15 of January's 31 days)
 * @example intervalLengthDate("2024-01-01", "2024-01-01", "day") // 0
 * @example intervalLengthDate("-271821-04-19", "-271821-04-20", "day") // 1 (first date of the range)
 * @example intervalLengthDate("+275760-09-12", "+275760-09-13", "month") // 0.03333333333333333 (1 of September's 30 days)
 * @example intervalLengthDate("2024-01-01", "2024-01-10", "hour") // null
 * @example intervalLengthDate("invalid", "2024-01-10", "day") // null
 */
export function intervalLengthDate(
  start: string,
  end: string,
  unit: string,
): number | null {
  if (typeof unit !== "string") {
    return null;
  }

  const resolvedUnit = resolveDateTimeUnit(unit);

  if (!isDateUnitName(resolvedUnit)) {
    return null;
  }

  if (dateIntervalOf(start, end) === null) {
    return null;
  }

  try {
    const { a: startVal, b: endVal } = parseCalendarDatePairForArithmetic(
      start,
      end,
    );

    // The length is measured against the interval's own start by `plainDurationTotal`, which does
    // not need the date one unit past the end (or the start's midnight) to be representable, so
    // the first and last dates of the range have a length in every unit.
    const duration = Temporal.Duration.from(
      calendarDateUntil(startVal, endVal, resolvedUnit as CalendarDateUnit),
    );
    return plainDurationTotal(startVal, duration, resolvedUnit, endVal);
  } catch {
    return null;
  }
}
