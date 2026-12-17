import type { Temporal } from "./temporal";
import {
  GREGORIAN_CYCLE_DAYS,
  GREGORIAN_STRUCTURED_CALENDARS,
} from "./measureNearRangeEnd";
import { timeUnitsNanoseconds } from "./zonedWallClockOperations";
import { divideToNumber } from "./zonedDifference/operations";
import { calendarDateAdd, calendarDateUntil } from "./temporalCompat";

/** The units a plain total is measured in. */
export type PlainTotalUnit =
  | "year"
  | "month"
  | "week"
  | "day"
  | "hour"
  | "minute"
  | "second"
  | "millisecond"
  | "microsecond"
  | "nanosecond";

const NS_PER_DAY = 86_400_000_000_000n;

// Plain days are 24 hours (TC39 TotalRelativeDuration), so every fixed unit has one length.
const FIXED_UNIT_NS: Record<
  Exclude<PlainTotalUnit, "year" | "month">,
  bigint
> = {
  week: 7n * NS_PER_DAY,
  day: NS_PER_DAY,
  hour: 3_600_000_000_000n,
  minute: 60_000_000_000n,
  second: 1_000_000_000n,
  millisecond: 1_000_000n,
  microsecond: 1_000n,
  nanosecond: 1n,
};

const FIELD = { year: "years", month: "months" } as const;

// A 400-year Gregorian cycle, in the unit it shifts (ISO 8601-1:2019 §4.3.2.1).
const CYCLE_IN_UNITS = { year: 400, month: 4800 } as const;

/** The signed nanoseconds of a duration's day, week and time fields (a plain day is 24 hours). */
function fixedNanoseconds(duration: Temporal.Duration): bigint {
  return (
    (BigInt(duration.weeks) * 7n + BigInt(duration.days)) * NS_PER_DAY +
    timeUnitsNanoseconds(duration)
  );
}

function isoDaysBetween(
  from: Temporal.PlainDate,
  to: Temporal.PlainDate,
): number {
  return from
    .withCalendar("iso8601")
    .until(to.withCalendar("iso8601"), { largestUnit: "days" }).days;
}

/**
 * Days from `lower` to the date one `unit` beyond `anchor`'s `whole` units, `sign` direction. When
 * that date is past the date range and the calendar follows the Gregorian structure, it is built
 * one 400-year cycle nearer and the cycle's days are added to the count, so the far window
 * boundary never has to exist.
 */
function windowNanoseconds(
  anchor: Temporal.PlainDate,
  lower: Temporal.PlainDate,
  unit: "year" | "month",
  whole: number,
  sign: 1 | -1,
): bigint {
  return (
    BigInt(Math.abs(windowDays(anchor, lower, unit, whole, sign))) * NS_PER_DAY
  );
}

function windowDays(
  anchor: Temporal.PlainDate,
  lower: Temporal.PlainDate,
  unit: "year" | "month",
  whole: number,
  sign: 1 | -1,
): number {
  const field = FIELD[unit];
  try {
    return isoDaysBetween(
      lower,
      calendarDateAdd(anchor, { [field]: whole + sign }, "constrain"),
    );
  } catch (error) {
    if (!GREGORIAN_STRUCTURED_CALENDARS.has(anchor.calendarId)) {
      throw error;
    }
    // Adding to `anchor` in one step keeps the day-of-month clamping of the unshifted date: the
    // shifted month has the same length and leap year (the cycle is 146,097 days, whole weeks).
    const shifted = calendarDateAdd(
      anchor,
      { [field]: whole + sign - sign * CYCLE_IN_UNITS[unit] },
      "constrain",
    );
    return isoDaysBetween(lower, shifted) + sign * GREGORIAN_CYCLE_DAYS;
  }
}

/**
 * `duration.total({ unit, relativeTo: anchor })` for a plain anchor, as TC39 `TotalRelativeDuration`
 * → `NudgeToCalendarUnit` defines it, without needing the date one further unit past the end to be
 * representable.
 *
 * - Not a runtime workaround: Temporal conformantly throws where that window boundary or the
 *   anchor's midnight lies outside the date range, and GMT measures the plain interval itself.
 * - Day, week and time units: the exact length over the unit's fixed length (a plain day is 24 h),
 *   from the anchor to the target when the duration has years or months.
 * - The count of whole months or years is taken from the anchor to the target. A duration's fields
 *   share one sign, so its time part never runs against its dates and `DifferenceISODateTime`'s
 *   day correction cannot apply.
 * - Month and year: `r1` whole units from the anchor plus the rest over the length in days of the
 *   next unit from `anchor + r1`. At the end of the range that window boundary is built a 400-year
 *   cycle nearer and its days added, for Gregorian-structured calendars only; any other calendar
 *   throws RangeError there. A total ending exactly on a whole unit needs no window.
 * - The result is one correctly rounded division of exact values.
 *
 * @param anchor the date the duration starts from, in any calendar
 * @param duration the signed duration to total; `anchor + duration` must be a date in range
 * @param unit the unit to measure in
 * @param target the date `anchor + duration` reaches when the caller already holds it (a lunisolar
 *   calendar's add does not always return what its until measured); read from `duration` when omitted
 * @returns the total, never `-0`; throws RangeError where the interval cannot be measured
 *
 * @example plainDurationTotal(Temporal.PlainDate.from("+275760-09-12"), Temporal.Duration.from({ days: 1 }), "month") // 1/30 of September, 0.03333333333333333
 */
export function plainDurationTotal(
  anchor: Temporal.PlainDate,
  duration: Temporal.Duration,
  unit: PlainTotalUnit,
  target?: Temporal.PlainDate,
): number {
  if (duration.sign === 0) {
    return 0;
  }
  const calendarFields = duration.years !== 0 || duration.months !== 0;
  if (!calendarFields && unit !== "year" && unit !== "month") {
    return divideToNumber(fixedNanoseconds(duration), FIXED_UNIT_NS[unit]);
  }

  // A time part of a day or more moves the target date (TC39 AdjustDateDurationRecord).
  const time = timeUnitsNanoseconds(duration);
  const endDate =
    target ??
    calendarDateAdd(
      anchor,
      {
        years: duration.years,
        months: duration.months,
        weeks: duration.weeks,
        days: duration.days + Number(time / NS_PER_DAY),
      },
      "constrain",
    );
  const remainder = time % NS_PER_DAY;
  // Nanoseconds from `from` to the target date-time.
  const rest = (from: Temporal.PlainDate): bigint =>
    BigInt(isoDaysBetween(from, endDate)) * NS_PER_DAY + remainder;

  if (unit !== "year" && unit !== "month") {
    // Years or months are set: the length is measured from the anchor to the target.
    return divideToNumber(rest(anchor), FIXED_UNIT_NS[unit]);
  }

  const sign = (Math.sign(isoDaysBetween(anchor, endDate)) || duration.sign) as
    | 1
    | -1;
  const field = FIELD[unit];
  let whole = calendarDateUntil(anchor, endDate, unit)[field];
  let lower = calendarDateAdd(anchor, { [field]: whole }, "constrain");
  if (rest(lower) === 0n) {
    return whole; // ends on a whole unit: no window needed
  }
  let window = windowNanoseconds(anchor, lower, unit, whole, sign);
  // The target lies past the window when the count is one short (TC39 ComputeNudgeWindow with
  // additionalShift): rerun it one unit further.
  if (BigInt(sign) * rest(lower) > window) {
    whole += sign;
    lower = calendarDateAdd(anchor, { [field]: whole }, "constrain");
    window = windowNanoseconds(anchor, lower, unit, whole, sign);
  }
  const fraction = BigInt(sign) * rest(lower);
  return divideToNumber(
    BigInt(whole) * window + BigInt(sign) * fraction,
    window,
  );
}
