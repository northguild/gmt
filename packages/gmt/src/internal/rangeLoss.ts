import { beforeChangeDate } from "./julianCutover";
import { fieldsAdded } from "./rangeAddedFields";
import { rangeRuns } from "./rangeDetector";
import { plainSpaces } from "./rangeFallback";
import { formatRangeChecked } from "./rangeRepairs";
import { Temporal } from "./temporal";

/*
 * D29, by pair: a range that is wrong for these two dates alone, where the pattern is right for
 * others, so the verdict per pattern (`rangeDetector.ts`) cannot see it. JavaScriptCore on macOS
 * prints three such ranges:
 *
 * - the year a range of a month and day adds is left out where the era is one the calendar writes
 *   by itself (`en-u-ca-buddhist`, `March 20 – March 21` for 2024 and 2025);
 * - a range that runs back in time to a date before 1582-10-15 counts that date in the Julian
 *   calendar (`Jul 30, 1997 – Aug 31, 1581` for 1581-09-10, which its single prints right);
 * - a range before the Hijra prints negative years AH (`-23 – -21 AH`) where its singles print
 *   `24 Before Hijra`.
 *
 * It is dormant behind `isRangeLossCompatNeeded` and goes with D29.
 */

/** A range as the engine printed it, and what its two dates are read from. */
export interface PrintedRange {
  /** The engine's text. */
  readonly text: string;
  /** The formatter that printed it. */
  readonly formatter: Intl.DateTimeFormat;
  /** The options it was built with. */
  readonly options: Intl.DateTimeFormatOptions;
  /** Its resolved options. */
  readonly resolved: Intl.ResolvedDateTimeFormatOptions;
  /** The greatest field that differs, as `greatestClass` names it. */
  readonly differs: string;
  /** The formatter of the singles, with the fields a range adds. */
  readonly singles: Intl.DateTimeFormat;
}

/** The parts that tell a year: `relatedYear` is the chinese and dangi one. */
const YEAR_PARTS: ReadonlySet<string> = new Set(["year", "relatedYear"]);

/**
 * The calendars with ICU's Gregorian cutover: a range counts an end before 1582-10-15 as Julian when
 * it runs back in time, also on an engine that prints the single dates of all five right (no D37).
 */
const BACKWARDS_WRONG: ReadonlySet<string> = new Set([
  "gregory",
  "iso8601",
  "buddhist",
  "japanese",
  "roc",
]);

/** The start of 1 Muharram AH 1 (ISO 0622-07-15, the earliest any islamic calendar puts it). */
const HIJRA_MS = Temporal.Instant.from(
  "0622-07-15T00:00:00Z",
).epochMilliseconds;

/** Whether the text leaves out a part of either end, of the types `wanted` names. */
function lacksPart(
  { text, singles }: PrintedRange,
  ends: readonly number[],
  wanted: (type: string) => boolean,
): boolean {
  const plain = plainSpaces(text);
  const runs = new Set(rangeRuns(plain));
  return ends.some((ms) =>
    singles
      .formatToParts(ms)
      .filter((part) => wanted(part.type))
      .some(
        ({ type, value }) =>
          // A number is compared as a number: a range may pad it otherwise.
          !(type === "era"
            ? plain.includes(plainSpaces(value))
            : rangeRuns(value).every((run) => runs.has(run))),
      ),
  );
}

/** How many numbers a text holds (a number's run starts with `#`). */
const numbersIn = (text: string): number =>
  rangeRuns(text).filter((run) => run.startsWith("#")).length;

/** Whether two texts hold other words or numbers, in any order. */
const holdOthers = (first: string, second: string): boolean =>
  rangeRuns(first).toSorted().join(" ") !==
  rangeRuns(second).toSorted().join(" ");

/**
 * Whether an engine's range leaves out or misstates a field of one of these two dates.
 *
 * @param range the range as printed
 * @param startMs the start in epoch milliseconds
 * @param endMs the end in epoch milliseconds
 * @returns `true` when the range is to be written from its two singles
 *
 * @example losesField({ text: "March 20 – March 21", ... }, Date.UTC(2024, 2, 20), Date.UTC(2025, 2, 21)) // true for `en-u-ca-buddhist`
 */
export function losesField(
  range: PrintedRange,
  startMs: number,
  endMs: number,
): boolean {
  const { text, formatter, options, resolved, differs } = range;
  const { calendar, timeZone } = resolved;
  const ends = [startMs, endMs];
  const surplus =
    numbersIn(text) -
    numbersIn(ends.map((ms) => range.singles.format(ms)).join(" "));
  if (
    fieldsAdded(options, calendar, differs).year !== undefined &&
    // Two years apart nothing is shared, so a number too few is a year: 1 can be the day too.
    (surplus < 0 || lacksPart(range, ends, (type) => YEAR_PARTS.has(type)))
  ) {
    return true;
  }
  if (
    calendar.startsWith("islamic") &&
    ends.some((ms) => ms < HIJRA_MS) &&
    // Across the Hijra a month and day is two eras apart, so the negative year is one too many.
    (surplus > 0 || lacksPart(range, ends, (type) => type === "era"))
  ) {
    return true;
  }
  if (
    !BACKWARDS_WRONG.has(calendar) ||
    startMs <= endMs ||
    beforeChangeDate(endMs, timeZone) === null
  ) {
    return false;
  }
  const forwards = formatRangeChecked(formatter, options, endMs, startMs);
  return forwards !== null && holdOthers(text, forwards);
}
