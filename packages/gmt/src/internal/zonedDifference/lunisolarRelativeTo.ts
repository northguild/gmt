import { isLunisolar } from "../lunisolar";
import type { ResolvedRelativeTo } from "../resolveDurationRelativeTo";
import { Temporal } from "../temporal";
import {
  endEpochOf,
  roundAtLimit,
  totalAtLimit,
  type DurationRoundOptions,
  type RoundingSettings,
  type Unit,
} from "./operations";

/*
 * `Duration#total`, `#round` and `Duration.compare` with a `chinese` or `dangi` `relativeTo` (the
 * runtime-workarounds step 4 exception): the host reads the calendar of that `relativeTo`, so these
 * measure by the specification with GMT's own date arithmetic (`calendarDateAdd`,
 * `calendarDateUntil`), the way `./nudgeOrigin.ts` does for a repeated hour.
 *
 * A plain `relativeTo` is measured as the start of its day in UTC. TC39 `Duration.prototype.total`
 * and `.round` with a `PlainDate` build the same end date (`CalendarDateAdd`), the same nudge
 * window (`NudgeToCalendarUnit`) and count a day as 24 hours, which is what UTC does, so one
 * operation serves both. Every other calendar keeps its current path.
 */

const NANOSECONDS_PER_DAY = 86_400_000_000_000n;
const MAX_INSTANT_NS = 8_640_000_000_000_000_000_000n;

/** Days from 1970-01-01 to an ISO date (proleptic Gregorian, civil-from-days inverse). */
function isoEpochDays(year: number, month: number, day: number): bigint {
  const y = BigInt(month <= 2 ? year - 1 : year);
  const era = (y >= 0n ? y : y - 399n) / 400n;
  const yearOfEra = y - era * 400n;
  const shifted = BigInt(month > 2 ? month - 3 : month + 9);
  const dayOfYear = (153n * shifted + 2n) / 5n + BigInt(day) - 1n;
  const dayOfEra =
    yearOfEra * 365n + yearOfEra / 4n - yearOfEra / 100n + dayOfYear;
  return era * 146_097n + dayOfEra - 719_468n;
}

/** The exact length of a day-and-time `duration`, a day counting as 24 hours (UTC). */
function dayTimeNanoseconds(duration: Temporal.Duration): bigint {
  const seconds =
    (BigInt(duration.weeks) * 7n + BigInt(duration.days)) * 86_400n +
    BigInt(duration.hours) * 3600n +
    BigInt(duration.minutes) * 60n +
    BigInt(duration.seconds);
  return (
    seconds * 1_000_000_000n +
    BigInt(duration.milliseconds) * 1_000_000n +
    BigInt(duration.microseconds) * 1_000n +
    BigInt(duration.nanoseconds)
  );
}

/**
 * TC39 `ISODateTimeWithinLimits`: strictly between the earliest and latest instant, each widened
 * by one day.
 */
function withinDateTimeLimits(epochNs: bigint): boolean {
  return (
    epochNs > -MAX_INSTANT_NS - NANOSECONDS_PER_DAY &&
    epochNs < MAX_INSTANT_NS + NANOSECONDS_PER_DAY
  );
}

/**
 * `Duration#total` and `#round` with a `PlainDate` `relativeTo` (TC39 `DifferencePlainDateTime…`):
 * the start and the end of a non-zero day-and-time duration must pass `ISODateTimeWithinLimits`.
 */
function assertEndInLimits(startNs: bigint, duration: Temporal.Duration): void {
  const length = dayTimeNanoseconds(duration);
  if (length === 0n) return;
  if (
    !withinDateTimeLimits(startNs) ||
    !withinDateTimeLimits(startNs + length)
  ) {
    throw new RangeError("The relativeTo end is outside the supported range");
  }
}

/** Whether `duration` carries years or months, which are the units that read the calendar. */
export function hasCalendarFields(duration: Temporal.Duration): boolean {
  return duration.years !== 0 || duration.months !== 0;
}

/** Whether `unit` is a year or a month. */
export function isCalendarUnit(unit: Unit | null): boolean {
  return unit === "year" || unit === "month";
}

/**
 * The zoned origin to measure from when `relativeTo` is a `chinese` or `dangi` date, date-time or
 * zoned date-time; `null` for anything else (no `relativeTo`, another calendar, an unannotated
 * string). A plain value reads its ISO fields only, through its `iso8601` view.
 *
 * `needsDate` says whether a year or month takes part. When it does not, a plain `relativeTo`
 * cannot change the answer (a day is 24 hours, and no month or year boundary is crossed), so a
 * fixed origin stands in for the measurement. That keeps a plain date one day past the instant
 * range measurable, as TC39 `ISODateTimeWithinLimits` allows. The range checks TC39 makes still
 * apply: with `endsOf` (the durations added to `relativeTo`), a start or end outside
 * `ISODateTimeWithinLimits` throws a `RangeError`, as the specification does. A zero duration adds
 * nothing and is not checked, matching native Temporal.
 */
export function lunisolarRelativeTo(
  relativeTo: ResolvedRelativeTo | undefined,
  needsDate: boolean,
  endsOf: readonly Temporal.Duration[] = [],
): Temporal.ZonedDateTime | null {
  if (typeof relativeTo !== "object" || !isLunisolar(relativeTo.calendarId)) {
    return null;
  }
  if (relativeTo instanceof Temporal.ZonedDateTime) return relativeTo;
  const iso = relativeTo.withCalendar("iso8601");
  if (!needsDate) {
    // Midnight of a date at the range limit is not an instant, so count its nanoseconds directly.
    const startNs =
      isoEpochDays(iso.year, iso.month, iso.day) * NANOSECONDS_PER_DAY;
    for (const duration of endsOf) assertEndInLimits(startNs, duration);
    return new Temporal.ZonedDateTime(0n, "UTC", relativeTo.calendarId);
  }
  const start = Temporal.PlainDate.from({
    year: iso.year,
    month: iso.month,
    day: iso.day,
  }).toZonedDateTime("UTC");
  return new Temporal.ZonedDateTime(
    start.epochNanoseconds,
    "UTC",
    relativeTo.calendarId,
  );
}

/** `Duration#total` from `origin`; `RangeError` where TC39 throws or has no value. */
export function lunisolarTotalBySpec(
  duration: Temporal.Duration,
  unitOption: string,
  unit: Unit | null,
  origin: Temporal.ZonedDateTime,
): number {
  const total =
    unit === null ? null : totalAtLimit(duration, origin, unitOption, unit);
  if (total === null) {
    throw new RangeError("Invalid total unit for a lunisolar relativeTo");
  }
  return total;
}

/** `Duration#round` from `origin`; `RangeError` where TC39 throws or has no value. */
export function lunisolarRoundBySpec(
  duration: Temporal.Duration,
  roundTo: DurationRoundOptions,
  settings: RoundingSettings | null,
  origin: Temporal.ZonedDateTime,
): Temporal.Duration {
  const rounded =
    settings === null
      ? null
      : roundAtLimit(duration, origin, roundTo, settings);
  if (rounded === null) {
    throw new RangeError("Invalid round options for a lunisolar relativeTo");
  }
  return rounded;
}

/** `Duration.compare` from `origin`: the order of the two exact ends. */
export function lunisolarCompareBySpec(
  one: Temporal.Duration,
  two: Temporal.Duration,
  origin: Temporal.ZonedDateTime,
): number {
  const first = endEpochOf(origin, one);
  const second = endEpochOf(origin, two);
  if (first === second) return 0;
  return first < second ? -1 : 1;
}
