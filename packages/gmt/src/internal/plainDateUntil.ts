import { roundingOptionsOf } from "./typedOptions";
import { isLunisolar } from "./lunisolar";
import { Temporal } from "./temporal";
import { calendarDateUntil } from "./temporalCompat";
import {
  roundRelativeDuration,
  toUnit,
  type DateUnit,
  type InternalDuration,
} from "./zonedDifference/operations";
import type { RoundingOptions } from "../types";
import type { RoundingMode } from "./temporalTypes";

/**
 * `start.until(end, ...)` for `chinese` and `dangi`, which GMT computes itself (the compat
 * exception for these two calendars): the engine's `CalendarDateUntil`, then TC39
 * `RoundRelativeDuration` for a smallest unit other than a whole day. A plain date has no time of
 * day, so the origin and the destination are the two dates at UTC midnight.
 *
 * The options are validated by an ISO probe, so a bad unit, increment or mode throws RangeError
 * exactly as `until` does; no calendar-specific option rule exists.
 */
function lunisolarUntil(
  start: Temporal.PlainDate,
  end: Temporal.PlainDate,
  largestUnit: string,
  rounding: {
    smallestUnit: string | undefined;
    roundingIncrement: number | undefined;
    roundingMode: RoundingMode | undefined;
  },
): Temporal.Duration {
  const probe = Temporal.PlainDate.from("2000-01-01");
  probe.until(probe, {
    largestUnit: largestUnit as Temporal.DateUnit,
    smallestUnit: rounding.smallestUnit as Temporal.DateUnit | undefined,
    roundingIncrement: rounding.roundingIncrement,
    roundingMode: rounding.roundingMode,
  });

  const largest = toUnit(largestUnit) as DateUnit;
  const smallest = (toUnit(rounding.smallestUnit ?? "day") ??
    "day") as DateUnit;
  const increment = rounding.roundingIncrement ?? 1;
  const unrounded = calendarDateUntil(start, end, largest);
  if (smallest === "day" && increment === 1) {
    return Temporal.Duration.from(unrounded);
  }

  const startIso = start.withCalendar("iso8601");
  const midnight = (date: Temporal.PlainDate): bigint =>
    date.withCalendar("iso8601").toZonedDateTime("UTC").epochNanoseconds;
  const rounded: InternalDuration = roundRelativeDuration(
    { date: unrounded, time: 0n },
    midnight(start),
    midnight(end),
    {
      timeZone: "UTC",
      calendar: start.calendarId,
      wall: startIso.toPlainDateTime(),
    },
    {
      largestUnit: largest,
      smallestUnit: smallest,
      increment,
      roundingMode: rounding.roundingMode ?? "trunc",
    },
  );
  return Temporal.Duration.from(rounded.date);
}

/**
 * `start.until(end, { largestUnit, ...rounding })` for two PlainDates in the same calendar, with
 * the date arithmetic and rounding of TC39 `DifferenceTemporalPlainDate`. `chinese` and `dangi`
 * use GMT's own engine; every other calendar uses the polyfill's `until`.
 *
 * @param start PlainDate the difference starts from
 * @param end PlainDate in the same calendar
 * @param largestUnit a date unit, singular or plural
 * @param options optional DifferenceOptions rounding controls
 * @returns the difference as a Temporal.Duration; throws RangeError on invalid input
 *
 * @example plainDateUntil(Temporal.PlainDate.from("2024-01-31"), Temporal.PlainDate.from("2024-03-01"), "months").toString() // "P1M1D"
 */
export function plainDateUntil(
  start: Temporal.PlainDate,
  end: Temporal.PlainDate,
  largestUnit: string,
  options?: RoundingOptions<Temporal.DateUnit>,
): Temporal.Duration {
  // Each option is read once (GetOption).
  const { smallestUnit, roundingIncrement, roundingMode } =
    roundingOptionsOf(options);
  if (isLunisolar(start.calendarId)) {
    return lunisolarUntil(start, end, largestUnit, {
      smallestUnit,
      roundingIncrement,
      roundingMode,
    });
  }
  return start.until(end, {
    largestUnit: largestUnit as Temporal.DateUnit,
    smallestUnit,
    roundingIncrement,
    roundingMode,
  });
}
