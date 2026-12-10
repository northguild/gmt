import { Temporal } from "./temporal";
import type { DateTimeUnit } from "../types";
import { DURATION_FIELD_BY_UNIT, getUnitSpan } from "./intervalCountHelpers";
import { floorDivide } from "./floorDivide";
import { NANOSECONDS_PER_DAY } from "./foreignEpochs";
import { ISO_WEEKDAYS, isoFieldsOf, isoWeekdayOf } from "./epochDay";
import {
  isLunisolar,
  lunisolarDateFromFields,
  lunisolarFieldsOf,
} from "./lunisolar";
import { calendarDateAdd, calendarDateUntil } from "./temporalCompat";
import { offsetTimeline } from "./offsetTimeline";
import {
  zonedNextTransition,
  zonedPreviousTransition,
} from "./zonedWallClockOperations";

/**
 * ISO day-of-week a week starts on: 1 = Monday .. 7 = Sunday, as `Temporal`'s `dayOfWeek` reads.
 */
export type WeekStartDay = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/**
 * Units the walker floors to: every `DateTimeUnit`, plus the calendar `quarter` (three local
 * months starting January, April, July or October). Internal only — the public unit types stay
 * unchanged.
 */
export type WalkerUnit = DateTimeUnit | "quarter";

/** The `Temporal.Duration` that advances a wall clock by one `unit`. */
function oneUnit(unit: WalkerUnit): Temporal.DurationLikeObject {
  return unit === "quarter"
    ? { months: 3 }
    : { [DURATION_FIELD_BY_UNIT[unit]]: 1 };
}

/** Wall-clock fields that a local day, week, month or year boundary resets. */
const MIDNIGHT = {
  hour: 0,
  minute: 0,
  second: 0,
  millisecond: 0,
  microsecond: 0,
  nanosecond: 0,
} as const;

/**
 * Wall-clock fields each unit's boundary resets. `week` is computed from the week start, and
 * `nanosecond` resets nothing, so neither is listed.
 */
const FIELDS_RESET_BY_UNIT = {
  year: { month: 1, day: 1, ...MIDNIGHT },
  month: { day: 1, ...MIDNIGHT },
  day: MIDNIGHT,
  hour: { minute: 0, second: 0, millisecond: 0, microsecond: 0, nanosecond: 0 },
  minute: { second: 0, millisecond: 0, microsecond: 0, nanosecond: 0 },
  second: { millisecond: 0, microsecond: 0, nanosecond: 0 },
  millisecond: { microsecond: 0, nanosecond: 0 },
  microsecond: { nanosecond: 0 },
} as const satisfies Record<
  Exclude<DateTimeUnit, "week" | "nanosecond">,
  Temporal.PartialTemporalLike<Temporal.DateTimeLikeObject>
>;

/**
 * Transitions walked over while sizing one bucket.
 *
 * Only transitions inside the bucket matter. No IANA zone has had more than two inside one
 * local month, but `Africa/Cairo` had four inside local 2010 (DST, suspended for Ramadan, then
 * resumed and ended), and the walk needs one step past the last of them to see it has left
 * the bucket — so the bound sits comfortably above five.
 */
const MAX_TRANSITION_WALKBACK = 8;

/**
 * `truncateLocal` for `chinese` and `dangi`, which GMT's own engine reads (the host never sees
 * the calendar). A year or month starts on its first day. Week, day and time boundaries need no
 * calendar, so they run on the `iso8601` view and return to the calendar.
 */
function truncateLunisolar(
  local: Temporal.PlainDateTime,
  unit: Exclude<WalkerUnit, "quarter">,
  weekStartsOn: WeekStartDay,
  calendar: "chinese" | "dangi",
): Temporal.PlainDateTime {
  const iso = local.withCalendar("iso8601");
  if (unit === "year" || unit === "month") {
    const fields = lunisolarFieldsOf(
      { year: iso.year, month: iso.month, day: iso.day },
      calendar,
    );
    const month = unit === "year" ? 1 : fields.month;
    const start = lunisolarDateFromFields(
      calendar,
      { year: fields.year, month, day: 1 },
      "constrain",
    );
    return Temporal.PlainDateTime.from(start).withCalendar(calendar);
  }
  return truncateLocal(iso, unit, weekStartsOn).withCalendar(calendar);
}

/**
 * `local` plus one `unit`. A `chinese` or `dangi` year or month steps on the engine's
 * calendar (clamping the day); every other unit is calendar-free and steps on the `iso8601` view.
 */
function addOneUnit(
  local: Temporal.PlainDateTime,
  unit: WalkerUnit,
): Temporal.PlainDateTime {
  const calendar = local.calendarId;
  if (!isLunisolar(calendar)) return local.add(oneUnit(unit));
  if (unit === "year" || unit === "month") {
    return calendarDateAdd(
      local.toPlainDate(),
      oneUnit(unit),
      "constrain",
    ).toPlainDateTime(local.toPlainTime());
  }
  return local
    .withCalendar("iso8601")
    .add(oneUnit(unit))
    .withCalendar(calendar);
}

/** `from` until `to` as exact hours-and-below; no calendar unit, so no calendar read. */
function wallClockBetween(
  from: Temporal.PlainDateTime,
  to: Temporal.PlainDateTime,
): Temporal.Duration {
  return isLunisolar(from.calendarId)
    ? from
        .withCalendar("iso8601")
        .until(to.withCalendar("iso8601"), { largestUnit: "hour" })
    : from.until(to, { largestUnit: "hour" });
}

/**
 * Truncate a wall clock to the start of its `unit`. Pure wall-clock arithmetic.
 *
 * Calendar-aware: `local` keeps its calendar, so a Hebrew month or year truncates to the
 * Hebrew one.
 */
function truncateLocal(
  local: Temporal.PlainDateTime,
  unit: WalkerUnit,
  weekStartsOn: WeekStartDay,
): Temporal.PlainDateTime {
  if (unit === "nanosecond") return local;

  const calendar = local.calendarId;
  if (unit === "quarter" && calendar !== "iso8601") {
    // Months 1, 4, 7, 10 of the year are a Gregorian rule: a calendar with a thirteenth month or a
    // leap month has no such quarters, and every caller reads its input as `iso8601`.
    throw new RangeError("A quarter is defined for the iso8601 calendar only");
  }
  if (isLunisolar(calendar) && unit !== "quarter") {
    return truncateLunisolar(local, unit, weekStartsOn, calendar);
  }

  if (unit === "quarter") {
    return local.with({
      month: Math.floor((local.month - 1) / 3) * 3 + 1,
      day: 1,
      ...MIDNIGHT,
    });
  }

  if (unit === "week") {
    return local
      .subtract({ days: (local.dayOfWeek - weekStartsOn + 7) % 7 })
      .with(MIDNIGHT);
  }

  return local.with(FIELDS_RESET_BY_UNIT[unit]);
}

/** `from` until `to` in whole calendar `unit`s (`month` or `year`), on the engine for `chinese` and `dangi`. */
function calendarSpan(
  from: Temporal.PlainDateTime,
  to: Temporal.PlainDateTime,
  unit: "month" | "year",
): Temporal.Duration {
  if (!isLunisolar(from.calendarId))
    return from.until(to, { largestUnit: unit });
  const { years, months } = calendarDateUntil(
    from.toPlainDate(),
    to.toPlainDate(),
    unit,
  );
  return Temporal.Duration.from({ years, months });
}

/** The local `unit` label `zoned` carries — what the wall clock read, with no zone opinion. */
function localUnitLabel(
  zoned: Temporal.ZonedDateTime,
  unit: WalkerUnit,
  weekStartsOn: WeekStartDay,
): string {
  return truncateLocal(zoned.toPlainDateTime(), unit, weekStartsOn).toString();
}

/** `instant` in `like`'s zone and calendar. `toZonedDateTimeISO` alone would drop the calendar. */
function inZoneOf(
  instant: Temporal.Instant,
  like: Temporal.ZonedDateTime,
): Temporal.ZonedDateTime {
  return instant
    .toZonedDateTimeISO(like.timeZoneId)
    .withCalendar(like.calendarId);
}

/**
 * The `unit` boundary reached from `zoned` without leaving its own offset stretch.
 *
 * The wall clock says how far into the unit `zoned` sits; that distance is then subtracted as
 * exact time, so the result keeps `zoned`'s offset instead of being re-resolved — which is
 * what stops a repeated wall time from being answered with the wrong pass of it.
 */
function boundaryInOwnOffset(
  zoned: Temporal.ZonedDateTime,
  unit: WalkerUnit,
  weekStartsOn: WeekStartDay,
): Temporal.ZonedDateTime {
  const local = zoned.toPlainDateTime();
  const elapsed = wallClockBetween(
    truncateLocal(local, unit, weekStartsOn),
    local,
  );

  return inZoneOf(zoned.toInstant().subtract(elapsed), zoned);
}

/**
 * The most recent zone transition at or before `zoned`, or null if there is none.
 *
 * `getTimeZoneTransition("previous")` is strict, so a transition sitting exactly on `zoned` is
 * missed by asking from `zoned` itself. Asking from a nanosecond later would find it, but throws at
 * the last representable instant, so this never steps past `zoned`: the first transition after
 * `zoned - 1 ns` is `zoned` itself exactly when a transition sits on it. At the first
 * representable instant there is no `zoned - 1 ns`, and nothing earlier, so that check is skipped.
 */
function transitionAtOrBefore(
  zoned: Temporal.ZonedDateTime,
  notBefore: Temporal.ZonedDateTime,
): Temporal.ZonedDateTime | null {
  try {
    if (transitionSitsOn(zoned)) {
      return zoned;
    }

    // The caller ignores a transition before `notBefore`, so the search stops there.
    return zonedPreviousTransition(zoned, notBefore.epochNanoseconds - 1n);
  } catch {
    return null;
  }
}

/** True when a zone transition happens exactly at `zoned`'s instant. */
function transitionSitsOn(zoned: Temporal.ZonedDateTime): boolean {
  let justBefore: Temporal.ZonedDateTime;
  try {
    justBefore = zoned.subtract({ nanoseconds: 1 });
  } catch {
    return false;
  }

  const next = zonedNextTransition(justBefore, zoned.epochNanoseconds);

  return next !== null && next.toInstant().equals(zoned.toInstant());
}

/** Units whose buckets are labelled by a local date: a repeated wall time inside one stays one bucket. */
const DATE_LABELLED_UNITS: ReadonlySet<WalkerUnit> = new Set([
  "year",
  "quarter",
  "month",
  "week",
  "day",
]);

/**
 * True when the local `unit` bucket restarts at `transition` rather than continuing through it.
 *
 * - **The label changes discontinuously** — every unit. `Pacific/Chatham` jumps 02:45 → 03:45,
 *   so the 03:00 hour begins at the transition even though the clock does not read 03:00:00; a
 *   local day whose midnight is skipped begins at 01:00 the same way; and `America/Goose_Bay`'s
 *   2010-11-07 fall-back re-enters 6 November, so that 59-minute stretch is its own day.
 * - **The clock lands on a unit boundary** — hours and smaller only. London goes back to
 *   01:00:00 exactly, so a second, separate 01:00 hour begins there — which is why a fall-back
 *   day has 25 hour buckets. `Australia/Lord_Howe` goes back to 01:30, mid-hour, so the hour it
 *   is already in simply runs longer: 90 minutes.
 * - **Day and larger never reopen on the same label.** `America/Havana` fell back 01:00 → 00:00
 *   on 2024-11-03: the clock lands on midnight, but the date is still 3 November, so that is one
 *   25-hour day starting at the first 00:00 — matching Temporal's `startOfDay()` and `hoursInDay`.
 */
function startsNewBucketAt(
  transition: Temporal.ZonedDateTime,
  unit: WalkerUnit,
  weekStartsOn: WeekStartDay,
): boolean {
  const local = transition.toPlainDateTime();
  if (
    !DATE_LABELLED_UNITS.has(unit) &&
    truncateLocal(local, unit, weekStartsOn).equals(local)
  ) {
    return true;
  }

  try {
    return (
      localUnitLabel(
        transition.subtract({ nanoseconds: 1 }),
        unit,
        weekStartsOn,
      ) !== localUnitLabel(transition, unit, weekStartsOn)
    );
  } catch {
    return true;
  }
}

/**
 * Return the instant the local `unit` containing `zoned` began — the bucket `zoned` falls in.
 *
 * A bucket is the run of instants sharing `zoned`'s local label *without interruption*, so
 * this walks back from `zoned` to where that run started. Re-resolving a truncated wall clock
 * cannot do the job, because truncation can land on a local time the zone never had and
 * Temporal's "compatible" disambiguation then relocates it:
 *
 * - **A gap pushes the boundary past the instant being floored.** `Pacific/Chatham` springs
 *   forward 02:45 → 03:45, so local 03:00 never happens; truncating 03:45 to the hour and
 *   resolving it lands fifteen minutes *after* the instant it was asked to floor.
 *   `Antarctica/Casey`'s three-hour 2020 jump lands three hours after.
 * - **A sub-hour fall-back answers with the wrong pass.** Chatham falls back 03:45 → 02:45,
 *   so local 02:00 and local 03:00 each name two instants an hour and three quarters apart,
 *   and "compatible" always picks the earlier — silently skipping a boundary.
 *
 * So the boundary is taken in `zoned`'s own offset, then extended back through any transition
 * the bucket runs straight through. See `startsNewBucketAt` for which those are.
 *
 * - Handles every `DateTimeUnit` plus `quarter`. Sub-hour units need the same own-offset treatment, because
 *   historic offsets carry seconds (`Africa/Monrovia` ran at −00:44:30 until 1972).
 * - Weeks start on `weekStartsOn` (ISO day number, Monday by default).
 * - Keeps `zoned`'s calendar, so a non-ISO month or year floors in that calendar.
 * - Returns null if the walk-back is still inside transitions after `MAX_TRANSITION_WALKBACK`
 *   of them, which no IANA zone comes close to. The last `start` reached at that point is
 *   only a partial answer, and a bounded walk that runs out answers with the sentinel.
 */
export function zonedUnitStart(
  zoned: Temporal.ZonedDateTime,
  unit: WalkerUnit,
  weekStartsOn: WeekStartDay = 1,
): Temporal.ZonedDateTime | null {
  let start = boundaryInOwnOffset(zoned, unit, weekStartsOn);
  let cursor = zoned;

  for (let i = 0; i < MAX_TRANSITION_WALKBACK; i++) {
    const transition = transitionAtOrBefore(cursor, start);

    // A transition exactly on `start` is still checked: Havana's second 00:00 is a unit-aligned
    // own-offset start that the day runs straight through.
    if (!transition || Temporal.ZonedDateTime.compare(transition, start) < 0) {
      return start;
    }

    if (startsNewBucketAt(transition, unit, weekStartsOn)) return transition;

    // The bucket runs through this transition, so it reaches into the older offset.
    const justBefore = transition.subtract({ nanoseconds: 1 });
    start = boundaryInOwnOffset(justBefore, unit, weekStartsOn);
    cursor = justBefore;
  }

  return null;
}

/**
 * The next `unit` boundary after `zoned`, reached without leaving its own offset stretch.
 */
function nextBoundaryInOwnOffset(
  zoned: Temporal.ZonedDateTime,
  unit: WalkerUnit,
  weekStartsOn: WeekStartDay,
): Temporal.ZonedDateTime {
  const local = zoned.toPlainDateTime();
  // Step first, then truncate: the current unit's start may lie before the representable range,
  // while the next unit's start does not. Both orders give the same boundary, because a one-unit
  // step clamps within the next unit (Jan 31 + 1 month = Feb 29, whose month starts on Feb 1).
  const remaining = wallClockBetween(
    local,
    truncateLocal(addOneUnit(local, unit), unit, weekStartsOn),
  );

  return inZoneOf(zoned.toInstant().add(remaining), zoned);
}

/**
 * `nextBoundaryInOwnOffset`, or null when that boundary lies past Temporal's last representable
 * instant — a transition before it may still open a representable bucket.
 */
function nextBoundaryWithinRange(
  zoned: Temporal.ZonedDateTime,
  unit: WalkerUnit,
  weekStartsOn: WeekStartDay,
): Temporal.ZonedDateTime | null {
  try {
    return nextBoundaryInOwnOffset(zoned, unit, weekStartsOn);
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
}

/**
 * Return the start of the bucket following the one containing `current` (which need not be that
 * bucket's start).
 *
 * Stepping a whole unit and re-flooring is wrong, because a bucket can be shorter than its
 * unit and would be stepped straight over: `Pacific/Chatham`'s 02:45 → 03:45 spring-forward
 * leaves a local 03:00 hour only fifteen minutes long. So this takes whichever comes first —
 * the next boundary in the current offset, or a transition that opens a bucket of its own —
 * and runs through any transition that does not.
 *
 * - Handles every `DateTimeUnit` plus `quarter`, weeks starting on `weekStartsOn` (Monday by default).
 * - Returns null if neither is reachable within `MAX_TRANSITION_WALKBACK` transitions, which
 *   no IANA zone comes close to.
 * - Throws a RangeError when the next bucket starts after the last representable instant.
 */
export function nextZonedBucketStart(
  current: Temporal.ZonedDateTime,
  unit: WalkerUnit,
  weekStartsOn: WeekStartDay = 1,
): Temporal.ZonedDateTime | null {
  let cursor = current;

  for (let i = 0; i < MAX_TRANSITION_WALKBACK; i++) {
    const boundary = nextBoundaryWithinRange(cursor, unit, weekStartsOn);
    // A transition after the boundary changes nothing, so the search stops there.
    const transition = zonedNextTransition(cursor, boundary?.epochNanoseconds);

    if (
      !transition ||
      (boundary !== null &&
        Temporal.ZonedDateTime.compare(transition, boundary) > 0)
    ) {
      if (boundary === null) {
        throw new RangeError(
          "the next bucket starts after the last representable instant",
        );
      }
      return boundary;
    }

    if (startsNewBucketAt(transition, unit, weekStartsOn)) {
      return transition.withCalendar(current.calendarId);
    }

    // The bucket runs through this transition; measure the rest of it in the new offset.
    cursor = transition.withCalendar(current.calendarId);
  }

  return null;
}

/**
 * Return the last instant of the local `unit` containing `zoned`: one nanosecond before the
 * next bucket starts.
 *
 * - Never earlier than `zoned`, because it is measured from the real bucket `zoned` is in —
 *   London's second 01:00 hour on a fall-back morning ends at 01:59:59.999999999 +00:00, not
 *   at the first pass's.
 * - Walks forward from `zoned` itself, never from its bucket's start. No transition between that
 *   start and `zoned` opens a bucket, so both walks reach the same next start — but the start may
 *   lie before the first representable instant (the month holding `-271821-04-20T00:00:00Z` began
 *   on 1 April), while the end does not.
 * - Returns null if the next bucket start cannot be found.
 */
export function zonedUnitEnd(
  zoned: Temporal.ZonedDateTime,
  unit: WalkerUnit,
  weekStartsOn: WeekStartDay = 1,
): Temporal.ZonedDateTime | null {
  const next = nextZonedBucketStart(zoned, unit, weekStartsOn);
  return next ? next.subtract({ nanoseconds: 1 }) : null;
}

/**
 * Transitions walked while counting buckets across a span.
 *
 * Counting visits every zone transition inside the span, never every bucket, so an hour count
 * across centuries stays cheap. 10,000 transitions is roughly 5,000 years of twice-yearly
 * daylight saving — past anything counted in one call — and keeps the worst case near a
 * second; a longer walk answers with the sentinel rather than running unbounded.
 */
const MAX_COUNTED_TRANSITIONS = 10_000;

/**
 * `countZonedBuckets` when `start`'s bucket began before the first representable instant (the
 * week, month or year holding `-271821-04-20T00:00:00Z`). `start` is then inside that bucket, not
 * on its start, so the span touches it once, plus every bucket from the next start on.
 */
function countFromBucketBeforeRange(
  start: Temporal.ZonedDateTime,
  end: Temporal.ZonedDateTime,
  unit: DateTimeUnit,
  weekStartsOn: WeekStartDay,
): number | null {
  const next = nextZonedBucketStart(start, unit, weekStartsOn);
  if (!next) return null;
  if (Temporal.ZonedDateTime.compare(next, end) >= 0) return 1;

  const rest = countZonedBuckets(next, end, unit, weekStartsOn);
  return rest === null ? null : rest + 1;
}

/** Nanoseconds in each unit below a day. */
const SUB_DAY_NANOSECONDS: Partial<Record<DateTimeUnit, bigint>> = {
  hour: 3_600_000_000_000n,
  minute: 60_000_000_000n,
  second: 1_000_000_000n,
  millisecond: 1_000_000n,
  microsecond: 1_000n,
  nanosecond: 1n,
};

/**
 * Which bucket a wall clock (nanoseconds, read as UTC) falls in, as an integer that rises by one
 * per bucket: the unit's count since the epoch, so a difference is the whole units between two
 * labels. Months and years are ISO; a calendar period of another calendar has no integer form.
 */
function bucketIndexOf(
  unit: DateTimeUnit,
  weekStartsOn: WeekStartDay,
): (wall: bigint) => bigint {
  const fixed = SUB_DAY_NANOSECONDS[unit];

  if (fixed !== undefined) {
    return (wall) => floorDivide(wall, fixed);
  }

  if (unit === "day") {
    return (wall) => floorDivide(wall, NANOSECONDS_PER_DAY);
  }

  if (unit === "week") {
    // Every week start falls on the same weekday, so `(start - anchor) / 7` is whole.
    const anchor = -(
      (isoWeekdayOf(0) - weekStartsOn + ISO_WEEKDAYS) %
      ISO_WEEKDAYS
    );

    return (wall) => {
      const day = Number(floorDivide(wall, NANOSECONDS_PER_DAY));
      const weekStart =
        day -
        ((isoWeekdayOf(day) - weekStartsOn + ISO_WEEKDAYS) % ISO_WEEKDAYS);

      return BigInt((weekStart - anchor) / ISO_WEEKDAYS);
    };
  }

  return (wall) => {
    const [year, month] = isoFieldsOf(
      Number(floorDivide(wall, NANOSECONDS_PER_DAY)),
    );

    return BigInt(unit === "year" ? year : year * 12 + month - 1);
  };
}

/**
 * The two questions `countZonedBuckets` asks of an offset change, in integers where the unit
 * allows: whether a change opens a bucket (`startsNewBucketAt`'s rule), and how many whole units
 * lie between the buckets two instants fall in. A month or year of a non-ISO calendar asks
 * Temporal, and only at a change that crosses a date.
 */
function bucketWalker(
  start: Temporal.ZonedDateTime,
  unit: DateTimeUnit,
  weekStartsOn: WeekStartDay,
): {
  opensBucket: (transition: bigint, before: bigint, after: bigint) => boolean;
  unitsBetween: (
    fromNs: bigint,
    fromOffset: bigint,
    toNs: bigint,
    toOffset: bigint,
  ) => number;
} {
  const sinceMidnight = (wall: bigint) =>
    floorDivide(wall, NANOSECONDS_PER_DAY);

  if (start.calendarId !== "iso8601" && (unit === "month" || unit === "year")) {
    const zonedAt = (ns: bigint) =>
      new Temporal.ZonedDateTime(ns, start.timeZoneId, start.calendarId);
    const label = (ns: bigint) =>
      truncateLocal(zonedAt(ns).toPlainDateTime(), unit, weekStartsOn);

    return {
      opensBucket: (transition, before, after) =>
        sinceMidnight(transition - 1n + before) !==
          sinceMidnight(transition + after) &&
        startsNewBucketAt(zonedAt(transition), unit, weekStartsOn),
      unitsBetween: (fromNs, _fromOffset, toNs) =>
        getUnitSpan(calendarSpan(label(fromNs), label(toNs), unit), unit),
    };
  }

  const index = bucketIndexOf(unit, weekStartsOn);
  const length = SUB_DAY_NANOSECONDS[unit];

  return {
    opensBucket: (transition, before, after) =>
      index(transition - 1n + before) !== index(transition + after) ||
      (length !== undefined && (transition + after) % length === 0n),
    unitsBetween: (fromNs, fromOffset, toNs, toOffset) =>
      Number(index(toNs + toOffset) - index(fromNs + fromOffset)),
  };
}

/**
 * Count the local `unit` buckets the half-open interval `[start, end)` touches, in `start`'s
 * zone and calendar. `end` must already be expressed in both.
 *
 * The count is the bucket `start` is in, plus every bucket that starts after it and at or
 * before `end` — less one when `end` sits exactly on a bucket start, since the interval does
 * not reach into that bucket. A calendar-unit difference between truncated endpoints gets
 * transitions wrong both ways: Chatham's 15-minute 03:00 hour is a bucket the difference
 * never sees, and Samoa's deleted 2011-12-30 is a day the difference counts anyway.
 *
 * - Between transitions the wall clock runs continuously, so buckets there are counted by the
 *   whole-unit difference of their local labels.
 * - A transition that does not open a bucket (see `startsNewBucketAt`) leaves the label
 *   running on, so it changes nothing and is stepped over.
 * - A transition that does open one closes the run before it and counts the new bucket.
 * - A `start` whose bucket began before the first representable instant still counts that
 *   bucket once.
 * - Returns null if either endpoint's bucket cannot be found, or the span crosses more than
 *   `MAX_COUNTED_TRANSITIONS` transitions.
 */
export function countZonedBuckets(
  start: Temporal.ZonedDateTime,
  end: Temporal.ZonedDateTime,
  unit: DateTimeUnit,
  weekStartsOn: WeekStartDay = 1,
): number | null {
  let startOfStart: Temporal.ZonedDateTime | null;
  try {
    startOfStart = zonedUnitStart(start, unit, weekStartsOn);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return countFromBucketBeforeRange(start, end, unit, weekStartsOn);
  }
  const startOfEnd = zonedUnitStart(end, unit, weekStartsOn);

  if (!startOfStart || !startOfEnd) return null;

  const timeline = offsetTimeline(
    { timeZone: start.timeZoneId, shiftNanoseconds: 0n },
    startOfStart.epochNanoseconds,
    startOfEnd.epochNanoseconds,
    MAX_COUNTED_TRANSITIONS - 1,
  );

  if (timeline === null) return null;

  const { changes, offsets } = timeline;
  const walker = bucketWalker(start, unit, weekStartsOn);
  const endNs = startOfEnd.epochNanoseconds;
  const reachesIntoEndBucket =
    startOfEnd.epochNanoseconds === end.epochNanoseconds ? 0 : 1;

  let spanned = 0;
  let runStart = startOfStart.epochNanoseconds;
  let runStartOffset = offsets[0];
  let runOffset = offsets[0];

  // One pass over the offset changes in the span, which the cap above bounds.
  for (let index = 0; index < changes.length; index++) {
    const transition = changes[index];
    const after = offsets[index + 1];

    if (walker.opensBucket(transition, runOffset, after)) {
      spanned +=
        walker.unitsBetween(
          runStart,
          runStartOffset,
          transition - 1n,
          runOffset,
        ) + 1;
      runStart = transition;
      runStartOffset = after;
    }

    runOffset = after;
  }

  return (
    spanned +
    walker.unitsBetween(runStart, runStartOffset, endNs, runOffset) +
    reachesIntoEndBucket
  );
}
