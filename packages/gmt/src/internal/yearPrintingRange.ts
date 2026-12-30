import {
  joinedParts,
  type Locals,
  sameDayFrom,
  STAND_YEAR,
  standIns,
} from "./rangeAddedText";
import { beforeJapaneseEras } from "./eraLayout";
import { localTime } from "./repairedFormatter";
import type { YearRangeContext } from "./rangeHooks";
import { rangeFieldsEqual } from "./rangeFieldValues";
import { writtenRange } from "./rangeStandText";
import type { Temporal } from "./temporal";
import { formatRangeChecked } from "./weekYearRange";
import { type DigitRun, digitRuns } from "./weekYearText";

/*
 * CORE-112: the range half of D25 and D27 (`yearPrinting.ts` holds the single-date half).
 * Installed by `rangeRepairs.ts` through `rangeHooks.ts`, so a bundle that formats single dates
 * never carries it. Removing it retires only the range repairs of D25 and D27: delete this file
 * and its entry in the `registerRangeHooks` call.
 *
 * - An end before 1873: the japanese formatter's own range of dates in later eras, with the true
 *   years, eras and zone name written over (`rangeStandText.ts`), else the two singles joined.
 * - D27: an era year printed with one digit in a range gains the formatter's zero.
 */

/**
 * The starts of the one-digit runs of `runs` whose text differs in `other`'s runs, when `other` has
 * as many runs (else none: a year printed as 元 changed the count).
 */
function changedSingleDigits(
  runs: readonly DigitRun[],
  other: string | null,
  digitSet: ReadonlySet<string>,
): number[] {
  const moved = other === null ? [] : digitRuns(other, digitSet);
  if (moved.length !== runs.length) {
    return [];
  }
  return runs
    .filter(
      (run, index) => run.text.length === 1 && run.text !== moved[index]?.text,
    )
    .map((run) => run.start);
}

/** The text with `zero` written before each run that starts at one of `starts`. */
function insertZeros(
  text: string,
  runs: readonly DigitRun[],
  starts: ReadonlySet<number>,
  zero: string,
): string {
  return runs
    .filter((run) => starts.has(run.start))
    .toReversed()
    .reduce(
      (out, run) => out.slice(0, run.start) + zero + out.slice(run.start),
      text,
    );
}

/**
 * D27 in a range: a digit run that changes when an endpoint moves by whole years is an era year,
 * and one digit gains a zero. A move (both ends, the first, the second) counts only when the
 * number of digit runs stays the same, so a year that prints as 元 is left alone.
 */
function paddedRange(
  context: YearRangeContext,
  text: string,
  a: number,
  b: number,
): string {
  const shiftedA = context.shiftOf(a);
  const shiftedB = context.shiftOf(b);
  if (shiftedA === null || shiftedB === null) {
    return text;
  }
  const runs = digitRuns(text, context.digitSet);
  const starts = new Set<number>();
  for (const [x, y] of [
    [shiftedA, shiftedB],
    [shiftedA, b],
    [a, shiftedB],
  ] as const) {
    const other = formatRangeChecked(context.formatter, context.options, x, y);
    for (const start of changedSingleDigits(runs, other, context.digitSet)) {
      starts.add(start);
    }
  }
  return insertZeros(text, runs, starts, context.zero);
}

/** A year of an earlier japanese era (Showa), for the end of a range that needs another era. */
const EARLIER_ERA_YEAR = 1927;

/** The same, later than Showa (Heisei), when the other end is a Showa date. */
const LATER_ERA_YEAR = 1990;

/**
 * The years stand-ins are sought from, one japanese era each. An era's narrow name can also be
 * another part of the range (`et` "R", Reiwa and Friday), so a later one is tried then.
 */
const STAND_ERA_YEARS = [STAND_YEAR, LATER_ERA_YEAR, EARLIER_ERA_YEAR];

/** The era year of a wall-clock time as stand-ins write it. */
type ShortYear = (moved: Temporal.PlainDateTime) => string;

/** Stand-ins for a range with both ends before 1873. */
function standsForBoth(
  locals: Locals,
  year: number,
  short: ShortYear,
): [Locals, Locals] | null {
  const lows: [number, number] = [year, year];
  if (locals[0].year > 0 !== locals[1].year > 0) {
    const earlier = locals[0].year < locals[1].year ? 0 : 1;
    // The date BC takes the earlier of two eras: Showa, or Heisei before Reiwa.
    const last = year === EARLIER_ERA_YEAR;
    lows[earlier] = last ? LATER_ERA_YEAR : EARLIER_ERA_YEAR;
    lows[1 - earlier] = last ? STAND_YEAR : year;
  }
  const stand = standIns(locals, lows, short);
  const other = stand && standIns(locals, lows, short, stand);
  return stand && other && [stand, other];
}

/** Stand-ins for the end at `end`, the one before 1873; the other is printed as it is. */
function standsForOne(
  locals: Locals,
  end: 0 | 1,
  short: ShortYear,
): [Locals, Locals] | null {
  const kept = locals[1 - end]!;
  // Its era, not its year: Showa ends and Heisei begins inside 1989.
  const low =
    kept.withCalendar("japanese").era === "showa"
      ? LATER_ERA_YEAR
      : EARLIER_ERA_YEAR;
  const taken = [short(kept)];
  const next = (from: number): Temporal.PlainDateTime | null => {
    const found = sameDayFrom(
      locals[end]!,
      from,
      (moved) => !taken.includes(short(moved)),
    );
    if (found !== null) taken.push(short(found));
    return found;
  };
  const first = next(low);
  const second = first && next(first.year + 1);
  if (first === null || second === null) {
    return null;
  }
  const pair = (moved: Temporal.PlainDateTime): Locals =>
    end === 0 ? [moved, kept] : [kept, moved];
  return [pair(first), pair(second)];
}

/**
 * Two pairs of stand-ins, differing only in their years, for a range with an end before 1873. Such
 * an end takes a later japanese era: the one from `year` for two dates of one Gregorian era, another
 * for the earlier of a date BC and a date AD, and for an end whose other date is printed as it is.
 */
function eraStands(
  context: YearRangeContext,
  locals: Locals,
  before: readonly [boolean, boolean],
  year: number,
): [Locals, Locals] | null {
  const short: ShortYear = (moved) => context.yearText(moved, true);
  return before[0] && before[1]
    ? standsForBoth(locals, year, short)
    : standsForOne(locals, before[0] ? 0 : 1, short);
}

/** The engine's own range layout with the true years and eras written in, else `null`. */
function standLayout(
  context: YearRangeContext,
  a: number,
  b: number,
  before: readonly [boolean, boolean],
): string | null {
  const { timeZone } = context.resolved;
  const locals = [localTime(a, timeZone), localTime(b, timeZone)] as const;
  const bothBefore = before[0] && before[1];
  // D27 pads an era year the range of one kept date would leave unpadded.
  if (context.pad && !bothBefore) {
    return null;
  }
  // With one end kept, its own era decides the other's.
  for (const year of bothBefore ? STAND_ERA_YEARS : [STAND_YEAR]) {
    const stands = eraStands(context, locals, before, year);
    const written =
      stands &&
      writtenRange(context, stands, [a, b], locals, {
        names: context.japaneseEraNames,
        added: context.addedEraName,
      });
    if (written) {
      return written;
    }
  }
  return null;
}

/**
 * A japanese range with one end before 1873 and one from 1873 on, read off the engine's range of
 * the same options with a stand-in for the early end, so that the later date is the engine's own.
 *
 * @param context the wrapper's formatter state
 * @param a the start in epoch milliseconds
 * @param b the end in epoch milliseconds
 * @returns the text, or `null` when the ends do not cross 1873 or the engine's text cannot be read
 *
 * @example crossingRangeText(context, Date.UTC(1700, 6, 18), Date.UTC(2025, 7, 9)) // "7/18/1700 AD – 8/9/7 Reiwa"
 */
export function crossingRangeText(
  context: YearRangeContext,
  a: number,
  b: number,
): string | null {
  const { timeZone } = context.resolved;
  const before = [
    beforeJapaneseEras(a, timeZone),
    beforeJapaneseEras(b, timeZone),
  ] as const;
  return before[0] === before[1] ? null : standLayout(context, a, b, before);
}

/**
 * A range with an end before 1873: the single when every field the range compares is equal
 * (ECMA-402 PartitionDateTimeRangePattern; never the printed text), else the japanese formatter's
 * own range of later dates with the true years, eras and zone name, else the two singles joined.
 */
function beforeErasRange(
  context: YearRangeContext,
  a: number,
  b: number,
  before: readonly [boolean, boolean],
): string {
  const gregorian = { ...context.resolved, calendar: "gregory" };
  if (rangeFieldsEqual(context.options, gregorian, a, b, true)) {
    return context.single(a);
  }
  return standLayout(context, a, b, before) ?? joinedParts(context, a, b);
}

/**
 * The range of a wrapped formatter (D25, D27).
 *
 * @param context the wrapper's state
 * @param a the start in epoch milliseconds
 * @param b the end in epoch milliseconds
 * @param before whether the start and the end precede 1873-01-01
 * @returns the text, `""` when a joiner is unavailable, or `null` when the year guard has no range
 *
 * @example yearRangeText(context, Date.UTC(1872, 11, 30), Date.UTC(1872, 11, 31), [true, true]) // "Dec 30 – 31, 1872 AD" for `en-u-ca-japanese` with `dateStyle: "medium"`
 */
export function yearRangeText(
  context: YearRangeContext,
  a: number,
  b: number,
  before: readonly [boolean, boolean],
): string | null {
  if (before[0] || before[1]) {
    return beforeErasRange(context, a, b, before);
  }
  const text = formatRangeChecked(context.formatter, context.options, a, b);
  return text !== null && context.pad ? paddedRange(context, text, a, b) : text;
}
