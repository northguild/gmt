import { fallbackTemplate, joinFallback } from "./rangeFallback";
import { localTime } from "./repairedFormatter";
import type { AddedRangeContext, AcrossErasContext } from "./rangeHooks";
import { writeZone } from "./rangeZoneName";
import { Temporal } from "./temporal";
import { formatRangeChecked } from "./weekYearRange";

/*
 * What an engine's range adds to its two dates, shared by the range halves of D25 and D37.
 *
 * A range the engine prints wrongly is read off the same range of two stand-in dates it prints
 * rightly: the same month, day, weekday and time, in another year. Which fields the two ends share
 * is kept, so the engine picks the layout the true dates take (ECMA-402
 * PartitionDateTimeRangePattern), and only years, era and zone name (`rangeZoneName.ts`) are written
 * after.
 *
 * Everything here reads range text. No range parts: a range pattern can hold the week-year letter
 * `Y` where the single pattern does not, V8 without commit 0426b0d1045d aborts the process in
 * `formatRangeToParts` on it (defect D23), and WebKit types that field `unknown`.
 */

/** The first ISO year the japanese calendar prints a Japanese era for. */
const FIRST_ERA_YEAR = 1873;

/**
 * The range as the locale's fallback joins two single texts (UTS #35 Part 4), or `""` when the
 * joiner or a single is unavailable (the house value).
 */
export function joinedTexts(
  { locale, numberingSystem }: Intl.ResolvedDateTimeFormatOptions,
  calendar: string,
  first: string,
  last: string,
): string {
  const template = fallbackTemplate(locale, numberingSystem, calendar);
  return template === null || first === "" || last === ""
    ? ""
    : joinFallback(template, first, last);
}

/**
 * The wrapper's two single texts, joined: what a range repair prints when it can write nothing
 * shorter.
 */
export function joinedParts(
  { resolved, parts }: AcrossErasContext,
  a: number,
  b: number,
): string {
  const text = (ms: number): string =>
    parts(ms)
      .map((part) => part.value)
      .join("");
  return joinedTexts(resolved, resolved.calendar, text(a), text(b));
}

/** A range's two wall-clock times. */
export type Locals = readonly [Temporal.PlainDateTime, Temporal.PlainDateTime];

/** A year every calendar here prints with three digits or more, after its last era began. */
export const STAND_YEAR = 3000;

/** A year of an earlier japanese era (Showa) that no engine prints wrongly. */
const EARLIER_ERA_YEAR = 1927;

/**
 * The first year each stand-in may take: two japanese dates of different eras take two eras, so
 * that the engine lays the range out as one across eras.
 */
export function standLows(calendar: string, locals: Locals): [number, number] {
  const lows: [number, number] = [STAND_YEAR, STAND_YEAR];
  const [first, last] = locals.map(
    (local) => local.toPlainDate().withCalendar(calendar).era,
  );
  if (calendar === "japanese" && first !== last) {
    lows[Temporal.PlainDateTime.compare(...locals) < 0 ? 0 : 1] =
      EARLIER_ERA_YEAR;
  }
  return lows;
}

/**
 * The wall-clock time in the first year from `from` with its month, day and weekday that `fits`,
 * or `null`. Every weekday of a 29 February comes round within the 400 years searched.
 */
export function sameDayFrom(
  local: Temporal.PlainDateTime,
  from: number,
  fits: (moved: Temporal.PlainDateTime) => boolean,
): Temporal.PlainDateTime | null {
  for (let year = from; year < from + 400; year++) {
    const moved = local.with({ year });
    if (
      moved.day === local.day &&
      moved.dayOfWeek === local.dayOfWeek &&
      fits(moved)
    ) {
      return moved;
    }
  }
  return null;
}

/**
 * Stand-ins for two wall-clock times: each has its month, day, weekday and time, in a year from
 * its end of `lows`. One true year gives one stand-in year; a later one a later year that `short`
 * writes differently. With `avoid`, `short` writes each differently from that earlier pair.
 *
 * @example standIns(locals, [3000, 3000], (local) => String(local.year % 100)) // 1549-12-29 -> 3013-12-29
 */
export function standIns(
  locals: Locals,
  lows: readonly [number, number],
  short: (moved: Temporal.PlainDateTime) => string,
  avoid?: Locals,
): Locals | null {
  const [one, two] = locals[0].year <= locals[1].year ? [0, 1] : [1, 0];
  const oneYear = locals[0].year === locals[1].year;
  const fresh = (moved: Temporal.PlainDateTime, end: number): boolean =>
    avoid === undefined || short(moved) !== short(avoid[end]!);
  const first = sameDayFrom(
    locals[one]!,
    oneYear ? Math.max(...lows) : lows[one]!,
    (moved) =>
      fresh(moved, one!) &&
      (!oneYear ||
        sameDayFrom(locals[two]!, moved.year, () => true)?.year === moved.year),
  );
  if (first === null) return null;
  const last = oneYear
    ? locals[two]!.with({ year: first.year })
    : sameDayFrom(
        locals[two]!,
        Math.max(lows[two]!, first.year + 1),
        (moved) => fresh(moved, two!) && short(moved) !== short(first),
      );
  if (last === null) return null;
  return one === 0 ? [first, last] : [last, first];
}

/** The instant a stand-in is in UTC. */
export function utcMs(stand: Temporal.PlainDateTime): number {
  return stand.toZonedDateTime("UTC").epochMilliseconds;
}

/** The engine's range of two stand-ins, or `null` when the year guard has no range. */
export function standRange(
  { options, twin }: AcrossErasContext,
  [x, y]: Locals,
): string | null {
  return formatRangeChecked(
    twin(),
    { ...options, timeZone: "UTC" },
    utcMs(x),
    utcMs(y),
  );
}

/**
 * The D25 half of a japanese formatter that shows no era or year of its own, for a range with an
 * end before 1873: the text of the formatter asked for the year and era when the range prints a
 * year, the range as the engine writes two eras (BC and a later one) or one year when they add
 * nothing, else `null` (the range stands).
 *
 * @param context the wrapper's formatter, and its dated and single texts
 * @param a the start in epoch milliseconds
 * @param b the end in epoch milliseconds
 * @returns the text, or `null`
 *
 * @example addedRangeText(context, Date.UTC(1700, 11, 31), Date.UTC(1701, 0, 1)) // "Dec 31, 1700 – Jan 1, 1701 AD"
 */
export function addedRangeText(
  context: AddedRangeContext,
  a: number,
  b: number,
): string | null {
  const { timeZone, calendar } = context.resolved;
  const locals = [localTime(a, timeZone), localTime(b, timeZone)] as const;
  if (locals.every((local) => local.year >= FIRST_ERA_YEAR)) {
    return null;
  }
  // AD runs on under the eras of Japan (`addedClass`): from it to one of them is years, not eras.
  const lows: readonly [number, number] = locals.every(({ year }) => year > 0)
    ? [STAND_YEAR, STAND_YEAR]
    : standLows(calendar, locals);
  const short = (moved: Temporal.PlainDateTime): string =>
    String(moved.year % 100);
  const stand = standIns(locals, lows, short);
  const other = stand && standIns(locals, lows, short, stand);
  if (stand === null || other === null) {
    return null;
  }
  // Two pairs that differ only in their years: texts that differ print one.
  const text = standRange(context, stand);
  if (text !== standRange(context, other)) {
    return context.dated(a, b);
  }
  // An engine can start an era of its own inside one AD year (1868): its range then names both.
  const sameYear = locals[0].year === locals[1].year && locals[0].year > 0;
  if (text === null || (lows[0] === lows[1] && !sameYear)) return null;
  // A zone name no form reads leaves no right short text.
  return (
    writeZone(context, text, [utcMs(stand[0]), utcMs(stand[1])], a, b) ??
    joinedParts(context, a, b)
  );
}
