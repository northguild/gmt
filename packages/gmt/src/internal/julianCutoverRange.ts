import { beforeChangeDate } from "./julianCutover";
import {
  localTime,
  type Locals,
  standIns,
  standLows,
  standRange,
  utcMs,
} from "./rangeAddedText";
import { writeZone } from "./rangeZoneName";
import type { CutoverRangeContext } from "./rangeHooks";
import { Temporal } from "./temporal";
import { formatRangeChecked } from "./weekYearRange";
import { digitRuns, digitSetOf } from "./weekYearText";

/*
 * The range half of defect D37 (`julianCutover.ts` holds the single-date half). Installed by
 * `rangeRepairs.ts` through `rangeHooks.ts`, so a bundle that formats single dates never carries
 * it.
 *
 * A range with a date before 1582-10-15 is the engine's range of two stand-in dates in the same
 * calendar with the same options (`rangeAddedText.ts`): years the engine prints rightly, with each
 * end's month, day, weekday, time and era side. Two such pairs differ only in their years, which
 * marks every year in the text; each is then written as the true date's year, and the zone name
 * (and a japanese era) as the true dates'.
 *
 * The text alone is read: range parts can abort V8 (defect D23).
 */

/** The first year of the roc calendar's Minguo era. */
const ROC_ERA_YEAR = 1912;

/** A year before Minguo has its stand-in there too, in years past the change date. */
const BEFORE_ROC_YEAR = 1583;

/** The year of one part of a single date, or `undefined`. */
const partOf = (
  parts: Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes,
): string | undefined => parts.find((part) => part.type === type)?.value;

/** A year of a stand-in in the range: its digits, and the words and text that replace them. */
type Spelling = {
  digits: string | undefined;
  words: string;
  year: string | undefined;
};

/**
 * Splits off the words some locales write beside every number (`az` with `arab`). The range holds
 * them before the digits, and a negative year's sign stands before them.
 */
function spellingOf(
  standing: string | undefined,
  year: string | undefined,
  set: ReturnType<typeof digitSetOf>,
): Spelling {
  const run = digitRuns(standing ?? "", set)[0];
  const words = standing?.slice(0, run?.start ?? 0) ?? "";
  return { digits: words ? run!.text : standing, words, year };
}

/** The one true year of a stand-in's year digits, or `null` when none or two answer. */
function yearFor(
  text: string,
  spellings: readonly ((end: number) => (string | undefined)[])[],
  set: ReturnType<typeof digitSetOf>,
): { words: string; year: string } | null {
  for (const spelling of spellings) {
    const [first, ...rest] = [0, 1]
      .map(spelling)
      .map(([standing, year]) => spellingOf(standing, year, set))
      .filter((each) => each.digits === text);
    if (first === undefined) continue;
    const { words, year } = first;
    return year === undefined || rest.some((each) => each.year !== year)
      ? null
      : { words, year };
  }
  return null;
}

/**
 * The text with each year of the stand-ins written as the true date's year, or `null` when a year
 * cannot be given to a date. A year is a digit run that differs in `other`, the same range of
 * another pair of stand-ins.
 */
function writeYears(
  context: CutoverRangeContext,
  text: string,
  other: string,
  stand: Locals,
  trueMs: readonly [number, number],
  locals: Locals,
): string | null {
  const digits = digitSetOf(context.resolved.numberingSystem);
  const runs = digitRuns(text, digits);
  const others = digitRuns(other, digits);
  if (runs.length !== others.length) {
    return null;
  }
  // The stand-in's year as a single date writes it, then as the calendar numbers it, in full and
  // in two digits: each with the true date's year written the same way.
  const spellings = [
    (end: number) => [
      partOf(context.twin().formatToParts(utcMs(stand[end]!)), "year"),
      partOf(context.parts(trueMs[end]!), "year"),
    ],
    ...[false, true].map((twoDigit) => (end: number) => [
      context.yearText(stand[end]!, twoDigit),
      context.yearText(locals[end]!, twoDigit),
    ]),
  ];
  let out = text;
  for (let index = runs.length - 1; index >= 0; index--) {
    const run = runs[index]!;
    if (run.text === others[index]!.text) {
      continue;
    }
    const first = yearFor(run.text, spellings, digits);
    if (first === null) {
      return null;
    }
    const start = out.slice(0, run.start).endsWith(first.words)
      ? run.start - first.words.length
      : run.start;
    out = out.slice(0, start) + first.year + out.slice(run.end);
  }
  return out;
}

/** Two pairs of stand-ins for the dates that differ only in their years. */
function twoStandIns(
  context: CutoverRangeContext,
  calendar: string,
  locals: Locals,
): readonly [Locals | null, Locals | null] {
  const lows = standLows(calendar, locals);
  if (calendar === "roc") {
    for (const [end, local] of locals.entries()) {
      if (local.year < ROC_ERA_YEAR) lows[end] = BEFORE_ROC_YEAR;
    }
  }
  const short = (stand: Temporal.PlainDateTime): string =>
    context.yearText(stand, true);
  const stand = standIns(locals, lows, short);
  return [stand, stand && standIns(locals, lows, short, stand)];
}

/**
 * The text with each stand-in's era name written as the true date's. Only a japanese range can
 * print stand-ins of an era that is not the true one.
 */
function writeEras(
  context: CutoverRangeContext,
  text: string,
  stand: Locals,
  trueMs: readonly [number, number],
): string {
  let out = text;
  for (const [end, ms] of trueMs.entries()) {
    const standing = partOf(
      context.twin().formatToParts(utcMs(stand[end]!)),
      "era",
    );
    const era = partOf(context.parts(ms), "era");
    if (standing !== undefined && era !== undefined && standing !== era) {
      out = out.replaceAll(standing, era);
    }
  }
  return out;
}

/**
 * The range text of a wrapped formatter (D37).
 *
 * @param context the wrapper's state
 * @param a the start in epoch milliseconds
 * @param b the end in epoch milliseconds
 * @returns the text, or `null` when a year cannot be written or the year guard has no range
 *
 * @example cutoverRangeText(context, Date.UTC(1549, 11, 29), Date.UTC(1549, 11, 31)) // "December 29 – 31, 2092 BE"
 */
export function cutoverRangeText(
  context: CutoverRangeContext,
  a: number,
  b: number,
): string | null {
  const { timeZone, calendar } = context.resolved;
  if (
    beforeChangeDate(a, timeZone) === null &&
    beforeChangeDate(b, timeZone) === null
  ) {
    return formatRangeChecked(context.formatter, context.options, a, b);
  }
  const locals = [localTime(a, timeZone), localTime(b, timeZone)] as const;
  const [stand, other] = twoStandIns(context, calendar, locals);
  if (stand === null || other === null) {
    return null;
  }
  const text = standRange(context, stand);
  const second = standRange(context, other);
  if (text === null || second === null) {
    return null;
  }
  let out = writeYears(context, text, second, stand, [a, b], locals);
  if (out === null) {
    return null;
  }
  out = writeEras(context, out, stand, [a, b]);
  return writeZone(context, out, [utcMs(stand[0]), utcMs(stand[1])], a, b);
}
