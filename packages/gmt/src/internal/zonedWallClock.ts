import { Temporal } from "./temporal";
import type { Disambiguation, Offset, Overflow } from "../types";
import {
  MAX_EPOCH_NANOSECONDS,
  MAX_ISO_EPOCH_DAYS,
  MIN_EPOCH_NANOSECONDS,
} from "./epochNanoseconds";
import { hasSecond60Field } from "./inputChecks";
import { hasZonedDateTimeShape } from "./isoStringBody";

/*
 * ---------------------------------------------------------------------------------------------
 * TC39 wall-clock abstract operations, kept for the zoned-difference port
 * ---------------------------------------------------------------------------------------------
 * `temporal-polyfill` 1.0.9 resolves every wall clock and start of day correctly, at the range
 * limits and before 1847, and matches an offset written with seconds exactly; `zonedDateTimeFrom`
 * is `Temporal.ZonedDateTime.from`. What remains here is the part `./zonedDifference/` and
 * `./zonedDifference/nudgeOrigin.ts` (D22) mirror from the specification:
 * `GetPossibleEpochNanoseconds`, `DisambiguatePossibleEpochNanoseconds` and `GetEpochNanosecondsFor`,
 * rebuilt from the `ZonedDateTime` constructor and `offsetNanoseconds`, plus the helpers that read
 * an offset or a range limit.
 * ---------------------------------------------------------------------------------------------
 */

/** Options accepted by `Temporal.ZonedDateTime.from`. */
export interface ZonedFromOptions {
  disambiguation?: Disambiguation;
  offset?: Offset;
  overflow?: Overflow;
}

type ResolvedDisambiguation = NonNullable<Disambiguation>;

const NANOSECONDS_PER_DAY = 86_400_000_000_000n;
const NANOSECONDS_PER_MINUTE = 60_000_000_000n;

const UNIX_EPOCH_DATE = new Temporal.PlainDate(1970, 1, 1);

/** RFC 9557 offset with a seconds field. */
export const UTC_OFFSET_WITH_SECONDS =
  /^[^[]*[Tt ][^[+\-−]*[+\-−]\d{2}:?\d{2}:?\d{2}/;

function epochDays(date: Temporal.PlainDate): number {
  return UNIX_EPOCH_DATE.until(date.withCalendar("iso8601"), {
    largestUnit: "day",
  }).days;
}

/**
 * True when the date part of a wall clock is inside the TC39 `CheckISODaysRange` limit, which
 * Temporal applies to the local date (not only the instant) under `prefer` and `reject`.
 *
 * @example isWithinIsoDaysRange(Temporal.PlainDateTime.from("-271821-04-20T00:00:00")) // true
 * @example isWithinIsoDaysRange(Temporal.PlainDateTime.from("-271821-04-19T23:59:00")) // false
 */
export function isWithinIsoDaysRange(wall: Temporal.PlainDateTime): boolean {
  return Math.abs(epochDays(wall.toPlainDate())) <= MAX_ISO_EPOCH_DAYS;
}

/** Offset time zones (`+10:00`) and `UTC` never consult tz data, so neither defect reaches them. */
export function isNamedTimeZone(timeZone: string): boolean {
  return (
    timeZone !== "UTC" && !timeZone.startsWith("+") && !timeZone.startsWith("-")
  );
}

/** TC39 `IsValidEpochNanoseconds`. */
export function isValidEpoch(epochNanoseconds: bigint): boolean {
  return (
    epochNanoseconds >= MIN_EPOCH_NANOSECONDS &&
    epochNanoseconds <= MAX_EPOCH_NANOSECONDS
  );
}

function clampEpoch(epochNanoseconds: bigint): bigint {
  if (epochNanoseconds < MIN_EPOCH_NANOSECONDS) return MIN_EPOCH_NANOSECONDS;
  if (epochNanoseconds > MAX_EPOCH_NANOSECONDS) return MAX_EPOCH_NANOSECONDS;
  return epochNanoseconds;
}

/** UTC offset in force at an instant, reading the nearest limit for an instant outside the range. */
export function offsetAt(timeZone: string, epochNanoseconds: bigint): bigint {
  return BigInt(
    new Temporal.ZonedDateTime(clampEpoch(epochNanoseconds), timeZone)
      .offsetNanoseconds,
  );
}

/** TC39 `GetUTCEpochNanoseconds`: the wall clock read as if it were UTC (may lie outside the range). */
export function utcEpochNanoseconds(wall: Temporal.PlainDateTime): bigint {
  const days = BigInt(epochDays(wall.toPlainDate()));
  const timeOfDay =
    BigInt(wall.hour) * 3_600_000_000_000n +
    BigInt(wall.minute) * NANOSECONDS_PER_MINUTE +
    BigInt(wall.second) * 1_000_000_000n +
    BigInt(wall.millisecond) * 1_000_000n +
    BigInt(wall.microsecond) * 1_000n +
    BigInt(wall.nanosecond);

  return days * NANOSECONDS_PER_DAY + timeOfDay;
}

/**
 * TC39 `GetPossibleEpochNanoseconds` for a named zone, with 05ce7a3's clamp: the exact times whose
 * wall clock in `timeZone` is `wall`, ascending — none in a gap, two in an overlap.
 *
 * @throws RangeError when a matching exact time lies outside the representable range
 */
export function possibleEpochNanoseconds(
  timeZone: string,
  wall: Temporal.PlainDateTime,
): bigint[] {
  const isoWall = wall.withCalendar("iso8601");
  const utc = utcEpochNanoseconds(isoWall);
  const offsetBefore = offsetAt(timeZone, utc - NANOSECONDS_PER_DAY);
  const offsetAfter = offsetAt(timeZone, utc + NANOSECONDS_PER_DAY);
  const offsets =
    offsetBefore === offsetAfter ? [offsetBefore] : [offsetBefore, offsetAfter];

  const candidates: bigint[] = [];
  for (const offset of offsets) {
    const candidate = utc - offset;

    if (!isValidEpoch(candidate)) {
      if (offsetAt(timeZone, candidate) === offset) {
        throw new RangeError(
          `${isoWall.toString()} in ${timeZone} is outside the supported range`,
        );
      }
      continue;
    }

    const resolved = new Temporal.ZonedDateTime(
      candidate,
      timeZone,
    ).toPlainDateTime();
    if (Temporal.PlainDateTime.compare(resolved, isoWall) === 0) {
      candidates.push(candidate);
    }
  }

  return candidates;
}

/** TC39 `DisambiguatePossibleEpochNanoseconds`. */
function disambiguatePossibleEpochNanoseconds(
  possible: bigint[],
  timeZone: string,
  wall: Temporal.PlainDateTime,
  disambiguation: ResolvedDisambiguation,
): bigint {
  if (possible.length === 1) return possible[0];

  if (disambiguation === "reject") {
    throw new RangeError(
      `${wall.toString()} in ${timeZone} is ambiguous or does not exist`,
    );
  }

  if (possible.length > 1) {
    return disambiguation === "later"
      ? possible[possible.length - 1]
      : possible[0];
  }

  // A gap: move the wall clock by the size of the offset change, then resolve again.
  const isoWall = wall.withCalendar("iso8601");
  const utc = utcEpochNanoseconds(isoWall);
  const shift = Number(
    offsetAt(timeZone, utc + NANOSECONDS_PER_DAY) -
      offsetAt(timeZone, utc - NANOSECONDS_PER_DAY),
  );

  const shifted =
    disambiguation === "earlier"
      ? possibleEpochNanoseconds(
          timeZone,
          isoWall.subtract({ nanoseconds: shift }),
        )
      : possibleEpochNanoseconds(timeZone, isoWall.add({ nanoseconds: shift }));

  if (shifted.length === 0) {
    throw new RangeError(
      `${wall.toString()} in ${timeZone} cannot be resolved`,
    );
  }

  return disambiguation === "earlier"
    ? shifted[0]
    : shifted[shifted.length - 1];
}

/** TC39 `GetEpochNanosecondsFor`. */
export function epochNanosecondsFor(
  timeZone: string,
  wall: Temporal.PlainDateTime,
  disambiguation: ResolvedDisambiguation,
): bigint {
  return disambiguatePossibleEpochNanoseconds(
    possibleEpochNanoseconds(timeZone, wall),
    timeZone,
    wall,
    disambiguation,
  );
}

/** TC39 `RoundNumberToIncrement(value, 1 minute, "half-expand")`. */
export function roundToMinute(nanoseconds: bigint): bigint {
  const sign = nanoseconds < 0n ? -1n : 1n;
  const magnitude = nanoseconds * sign;
  const quotient = magnitude / NANOSECONDS_PER_MINUTE;
  const remainder = magnitude % NANOSECONDS_PER_MINUTE;
  const rounded =
    remainder * 2n >= NANOSECONDS_PER_MINUTE ? quotient + 1n : quotient;

  return rounded * NANOSECONDS_PER_MINUTE * sign;
}

/** Offset nanoseconds of a UTC offset string (`"+10:00"`, `"-04:56:02"`), parsed by Temporal. */
export function utcOffsetStringNanoseconds(offset: string): bigint {
  const utcMidnight = Temporal.ZonedDateTime.from(
    { year: 1970, month: 1, day: 1, timeZone: "UTC", offset },
    { offset: "use" },
  );
  return -utcMidnight.epochNanoseconds;
}

/**
 * `Temporal.ZonedDateTime.from`.
 *
 * @param item RFC 9557 zoned string or ZonedDateTime-like property bag
 * @param options Temporal `disambiguation` / `offset` / `overflow`
 * @returns the resolved Temporal.ZonedDateTime; throws where TC39 Temporal throws
 */
export function zonedDateTimeFrom(
  item: string | Temporal.ZonedDateTimeLike,
  options?: ZonedFromOptions,
): Temporal.ZonedDateTime {
  return Temporal.ZonedDateTime.from(item, options);
}

/**
 * How far apart a limited search reads the offset: 5 days. Two changes of one zone that undo each
 * other would be missed if both fell in one step, so the step stays more than a day under the
 * closest pair in the tz database (601,200 s). `zonedWallClockTransitions.test.ts` checks the pair in
 * the weekly native-suite run, where Temporal reads the engine's own data.
 */
export const TRANSITION_STEP_NANOSECONDS = 5n * NANOSECONDS_PER_DAY;

/**
 * The longest span a limited search reads step by step: three 366-day years, at most 220 steps.
 * Temporal's own search goes at least that far past its start, so within it both give the same
 * answer. A longer search goes to Temporal whole: past that point the answers could differ, and
 * each step makes a Temporal object, which over decades costs more than Temporal's own reads.
 */
const MAX_STEPPED_SPAN = 3n * 366n * NANOSECONDS_PER_DAY;

/**
 * How many days on a limited search looks first: 26, 13 and 39 weeks. In a zone with summer time
 * one of them, most often the first, has the other offset, and then Temporal's own search is short.
 */
const PROBE_DAYS = [182n, 91n, 273n];

/** A span of time in which a zone keeps one offset: no change after `after`, up to `through`. */
interface QuietSpan {
  after: bigint;
  through: bigint;
}

/**
 * One span for each zone that a limited search has stepped through and found no change in. The
 * offsets of a zone are fixed by the host data, so it stays true. Without it, a zone with no summer
 * time would be stepped through again on every call.
 */
const quietSpans = new Map<string, QuietSpan>();

/** Past this many zones the map clears. */
const MAX_QUIET_SPANS = 1024;

/** Remember a span without a change. It joins the zone's last one where they meet, or replaces it. */
function rememberQuietSpan(timeZone: string, span: QuietSpan): void {
  const known = quietSpans.get(timeZone);
  if (known && span.after <= known.through && known.after <= span.through) {
    if (span.after < known.after) known.after = span.after;
    if (span.through > known.through) known.through = span.through;
    return;
  }
  if (quietSpans.size >= MAX_QUIET_SPANS) quietSpans.clear();
  quietSpans.set(timeZone, span);
}

/**
 * Where to start Temporal's transition search so that it stops at the first change it meets.
 *
 * `getTimeZoneTransition` takes no limit. Where a zone has no change near the start, it reads on to
 * three years past today, or back to 1843: thousands of `Intl.DateTimeFormat` reads for an answer
 * the caller then discards. So this first looks for another offset at three points up to 39 weeks
 * on, past `limit` too: Temporal's search stops by then, and it is the fastest. Where all three are
 * the same, this reads the offset in steps from `from` to `limit` and stops at the first step that
 * holds a change. No formula gives the next change of a zone, so it has to step. A span without a
 * change is remembered, and a later search inside it answers at once.
 *
 * @param timeZone the zone; `UTC` and an offset zone never change, and Temporal answers at once
 * @param from where the search starts, in epoch nanoseconds; a change exactly here counts only when
 *   searching back
 * @param limit where it ends, after `from` or before it; a change exactly here counts only when
 *   searching forward
 * @param startOffset the zone's offset at `from`, in nanoseconds, when the caller already holds it;
 *   reading it again costs a Temporal object
 * @returns the end nearest `from` of the first step that holds a change, `from` itself when the
 *   span is not stepped, or null when no change lies between the two. Temporal's search from there
 *   can still find a change past `limit`
 *
 * @example transitionSearchStart("UTC", 0n, 1n) // 0n
 * @example transitionSearchStart("Asia/Tokyo", 0n, 86_400_000_000_000n) // null
 */
export function transitionSearchStart(
  timeZone: string,
  from: bigint,
  limit: bigint,
  startOffset?: number,
): bigint | null {
  const isForward = limit > from;
  const span = isForward ? limit - from : from - limit;
  if (!isNamedTimeZone(timeZone) || span > MAX_STEPPED_SPAN) return from;

  const after = isForward ? from : limit;
  const through = isForward ? limit : from;
  const quiet = quietSpans.get(timeZone);
  if (quiet && quiet.after <= after && through <= quiet.through) return null;

  const offset =
    startOffset === undefined ? offsetAt(timeZone, from) : BigInt(startOffset);
  // A shorter span takes no more steps than there are points to look at.
  const isProbed =
    span > BigInt(PROBE_DAYS.length) * TRANSITION_STEP_NANOSECONDS;
  for (const days of isProbed ? PROBE_DAYS : []) {
    const probe = days * NANOSECONDS_PER_DAY;
    const at = isForward ? from + probe : from - probe;
    if (offsetAt(timeZone, at) !== offset) return from;
  }
  for (let near = 0n; near < span; near += TRANSITION_STEP_NANOSECONDS) {
    const next = near + TRANSITION_STEP_NANOSECONDS;
    const far = next < span ? next : span;
    if (offsetAt(timeZone, isForward ? from + far : from - far) !== offset) {
      return isForward ? from + near : from - near;
    }
  }
  rememberQuietSpan(timeZone, { after, through });
  return null;
}

/**
 * The first offset change after `from` and up to `until` in a named zone, as the runtime reports it
 * (`getTimeZoneTransition("next")`).
 *
 * @param timeZone a named zone
 * @param from the instant to search after (exclusive), in epoch nanoseconds
 * @param until the last instant to search (inclusive), in epoch nanoseconds. The search reads no
 *   further when that is within three 366-day years of `from`
 * @returns the change's epoch nanoseconds, or null when there is none (or `from` is past the range)
 */
export function nextTransitionAfter(
  timeZone: string,
  from: bigint,
  until: bigint,
): bigint | null {
  if (!isValidEpoch(from) || until <= from) return null;
  const zoned = new Temporal.ZonedDateTime(from, timeZone);
  const start = transitionSearchStart(
    timeZone,
    from,
    until,
    zoned.offsetNanoseconds,
  );
  if (start === null) return null;
  const next = (
    start === from ? zoned : new Temporal.ZonedDateTime(start, timeZone)
  ).getTimeZoneTransition("next");
  return next === null || next.epochNanoseconds > until
    ? null
    : next.epochNanoseconds;
}

/**
 * The check behind `isValidZonedDateTime`: the ISO calendar `ZonedDateTime` a zoned string names,
 * or `null`.
 *
 * The string must have GMT's strict extended shape and no second 60, then `zonedDateTimeFrom`
 * reads it. The zone id must be non-empty and the calendar ISO.
 *
 * @param value the candidate; a value that is not a string is not a zoned date-time
 * @returns the `ZonedDateTime` `zonedDateTimeFrom` returns for it, else `null`
 *
 * @example zonedDateTimeOf("2024-03-10T12:00:00+00:00[UTC]")?.timeZoneId // "UTC"
 * @example zonedDateTimeOf("2024-03-10T12:00:00") // null
 * @example zonedDateTimeOf(null) // null
 */
export function zonedDateTimeOf(value: unknown): Temporal.ZonedDateTime | null {
  if (typeof value !== "string" || value.length === 0) {
    return null;
  }
  if (hasSecond60Field(value) || !hasZonedDateTimeShape(value)) {
    return null;
  }
  try {
    const zonedDateTime = zonedDateTimeFrom(value);
    return zonedDateTime.timeZoneId.length > 0 &&
      zonedDateTime.calendarId === "iso8601"
      ? zonedDateTime
      : null;
  } catch {
    return null;
  }
}

/**
 * Every value in `values` that `zonedDateTimeOf` reads, in order, each parsed once. A value that
 * is not a zoned date-time is left out, and so is an empty slot of a sparse array.
 *
 * @param values the candidates
 * @returns the `ZonedDateTime` of each valid candidate
 *
 * @example zonedDateTimesOf(["2024-03-10T12:00:00+00:00[UTC]", "bad"]).length // 1
 * @example zonedDateTimesOf([]).length // 0
 */
export function zonedDateTimesOf(
  values: readonly unknown[],
): Temporal.ZonedDateTime[] {
  const parsed: Temporal.ZonedDateTime[] = [];
  values.forEach((value) => {
    const zonedDateTime = zonedDateTimeOf(value);
    if (zonedDateTime !== null) {
      parsed.push(zonedDateTime);
    }
  });
  return parsed;
}
