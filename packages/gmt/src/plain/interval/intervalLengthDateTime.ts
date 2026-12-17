import { dateTimeIntervalOf } from "../../internal/intervalChecks";
import { isDateTimeUnitName } from "../../internal/unitNames";
import { plainDurationTotal, resolveDateTimeUnit } from "../../internal";

/**
 * Return the exact length of a datetime interval in `unit`, as a real (possibly fractional) number.
 *
 * - Distinct from `intervalCountDateTime`, which counts calendar/clock `unit` boundaries
 *   *crossed* rather than measuring exact duration — an interval from 23:59 to 00:01 touches 2
 *   day boundaries via `intervalCountDateTime` but has an exact length of ~0.0014 days via
 *   `intervalLengthDateTime`.
 * - Follows `Temporal.Duration.prototype.total` semantics, which resolve calendar units (month, year)
 *   against the interval's own start so a partial month is expressed as a true fraction rather
 *   than truncated.
 * - Measures every date-time of the range, `-271821-04-19T00:00:00.000000001` to
 *   `+275760-09-13T23:59:59.999999999`, in every unit.
 * - Returns `0` for a zero-length interval (`start === end`).
 * - Returns `null` on invalid input (unparseable start/end, `start > end`, unsupported unit).
 *
 * @param start ISO PlainDateTime string for the interval start
 * @param end ISO PlainDateTime string for the interval end
 * @param unit unit string — any `DateTimeUnit`
 * @returns exact length of the interval expressed in `unit`, or null on invalid input
 *
 * @example intervalLengthDateTime("2024-01-01T23:59:00", "2024-01-02T00:01:00", "day") // 0.001388888888888889
 * @example intervalLengthDateTime("2024-01-01T23:59:00", "2024-01-02T00:01:00", "minute") // 2
 * @example intervalLengthDateTime("2024-01-01T00:00:00", "2024-01-01T00:00:00", "day") // 0
 * @example intervalLengthDateTime("+275760-09-12T00:00:00", "+275760-09-13T00:00:00", "month") // 0.03333333333333333 (1 of September's 30 days, at the end of the range)
 * @example intervalLengthDateTime("invalid", "2024-01-02T00:00:00", "day") // null
 */
export function intervalLengthDateTime(
  start: string,
  end: string,
  unit: string,
): number | null {
  if (typeof unit !== "string") {
    return null;
  }

  const resolvedUnit = resolveDateTimeUnit(unit);

  if (!isDateTimeUnitName(resolvedUnit)) {
    return null;
  }

  const bounds = dateTimeIntervalOf(start, end);
  if (bounds === null) {
    return null;
  }

  try {
    const [startVal, endVal] = bounds;

    const duration = startVal.until(endVal, { largestUnit: resolvedUnit });

    // total() gives the exact elapsed length, unlike intervalCountDateTime's boundary-crossing
    // count — 23:59 -> 00:01 is 2 day boundaries via intervalCountDateTime but ~0.0014 days here.
    // The anchor is the start's date (TC39 reduces a PlainDateTime `relativeTo` to its date), and
    // `plainDurationTotal` needs neither that date's midnight nor the date one unit past the end
    // to be representable.
    return plainDurationTotal(startVal.toPlainDate(), duration, resolvedUnit);
  } catch {
    return null;
  }
}
