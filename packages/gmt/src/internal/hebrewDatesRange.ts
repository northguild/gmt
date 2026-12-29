import { cachedFormatter } from "./formatterCache";
import {
  donorYear,
  movedTo,
  partValue,
  yearPartOf,
  type HebrewDate,
} from "./hebrewDates";
import { joinedParts, standRange, utcMs } from "./rangeAddedText";
import { localTime } from "./repairedFormatter";
import type { HebrewRangeContext } from "./rangeHooks";
import { writeZone } from "./rangeZoneName";
import { Temporal } from "./temporal";
import { formatRangeChecked } from "./weekYearRange";

/*
 * The range half of defect D38 (`hebrewDates.ts` holds the single-date half). Installed by
 * `rangeRepairs.ts` through `rangeHooks.ts`, so a bundle that formats single dates never carries
 * it.
 *
 * A range with a date the engine miscounts is the engine's range of two stand-in dates in donor
 * years, in UTC (`rangeAddedText.ts`): each end's Hebrew month, day and wall-clock time, in a year
 * of the same shape, so the engine picks the layout the true dates take. Two such pairs differ only
 * in their years, which marks every year in the text; each is then written as the true year, with
 * the sign the engine's numbers take, and the zone name as the true instants' one.
 *
 * The text alone is read: range parts can abort V8 (defect D23).
 */

type Ends = readonly [HebrewDate, HebrewDate];
type Stand = readonly [Temporal.PlainDateTime, Temporal.PlainDateTime];

/** A year as one end has it in the two renderings, and as it truly is. */
type Year = readonly [first: string, second: string, truth: string];

/**
 * Two pairs of stand-ins: ends in one true year share a donor year, others keep their order, and no
 * two donor years of the four end in the same two digits.
 */
function standPairs(ends: Ends): [Stand, Stand] {
  const years = [...new Set(ends.map((end) => end.date.year))].toSorted(
    (x, y) => x - y,
  );
  const taken = new Set<number>();
  const pair = (): Stand => {
    const donors = new Map<number, number>();
    let previous = 0;
    for (const year of years) {
      const after = previous;
      previous = donorYear(
        ends.filter((end) => end.date.year === year).map((end) => end.date),
        (each) => each > after && !taken.has(each % 100),
      );
      taken.add(previous % 100);
      donors.set(year, previous);
    }
    return ends.map((end) =>
      Temporal.Instant.fromEpochMilliseconds(
        movedTo(end, donors.get(end.date.year)!, "UTC"),
      )
        .toZonedDateTimeISO("UTC")
        .toPlainDateTime(),
    ) as unknown as Stand;
  };
  return [pair(), pair()];
}

/**
 * The years of the stand-ins as the range can write them, each with the true year written the same
 * way: as a number, in full or in two digits, or as a single date writes it. The number's minus sign
 * is the locale's, which some single patterns keep outside the year. Longest first.
 */
function yearsOf(
  context: HebrewRangeContext,
  ends: Ends,
  [one, two]: readonly [Stand, Stand],
): Year[] {
  const twin = context.twin();
  const { locale, numberingSystem } = context.resolved;
  const number = (year: number, minimumIntegerDigits: number): string =>
    cachedFormatter("NumberFormat", locale, {
      numberingSystem,
      useGrouping: false,
      minimumIntegerDigits,
    }).format(year);
  return ends
    .flatMap((end, index): Year[] => {
      const stands = [one[index]!, two[index]!];
      const [a, b] = stands.map(
        (stand) => stand.toPlainDate().withCalendar("hebrew").year,
      ) as [number, number];
      const [x, y] = stands.map((stand) =>
        partValue(twin.formatToParts(utcMs(stand)), "year"),
      );
      const truth = yearPartOf(twin, end.date.year, "UTC");
      const { year } = end.date;
      return [
        [number(a, 1), number(b, 1), number(year, 1)],
        // ICU's two digits are the remainder, which keeps the sign: -1200 is -00.
        [number(a % 100, 2), number(b % 100, 2), number(year % 100, 2)],
        ...(x === undefined || y === undefined || truth === undefined
          ? []
          : [[x, y, truth] as const]),
      ];
    })
    .toSorted((p, q) => q[0].length - p[0].length);
}

/** The text of `first` with each year that differs in `second` written as the true year. */
function writeYears(
  first: string,
  second: string,
  years: readonly Year[],
): string | null {
  let out = "";
  let i = 0;
  let j = 0;
  while (i < first.length || j < second.length) {
    const year = years.find(
      ([a, b]) => a !== b && first.startsWith(a, i) && second.startsWith(b, j),
    );
    if (year !== undefined) {
      out += year[2];
      i += year[0].length;
      j += year[1].length;
    } else if (first[i] === second[j] && i < first.length) {
      out += first[i];
      i += 1;
      j += 1;
    } else {
      return null;
    }
  }
  return out;
}

/**
 * The range text of a wrapped formatter (D38).
 *
 * @param context the wrapper's state
 * @param a the start in epoch milliseconds
 * @param b the end in epoch milliseconds
 * @returns the text, or `null` when the year guard has no range for a repaired formatter's own dates
 *
 * @example hebrewRangeText(context, Date.parse("-005000-06-15T00:00:00Z"), Date.parse("-005000-06-16T00:00:00Z")) // "15 – 16 Tamuz -1240"
 */
export function hebrewRangeText(
  context: HebrewRangeContext,
  a: number,
  b: number,
): string | null {
  if (context.miscounted(a) === null && context.miscounted(b) === null) {
    return formatRangeChecked(context.formatter, context.options, a, b);
  }
  const { timeZone } = context.resolved;
  const ends = [a, b].map((ms) => {
    const local = localTime(ms, timeZone);
    return {
      date: local.toPlainDate().withCalendar("hebrew"),
      time: local.toPlainTime(),
    };
  }) as unknown as Ends;
  const stands = standPairs(ends);
  const first = standRange(context, stands[0]);
  const second = standRange(context, stands[1]);
  const out =
    first === null || second === null
      ? null
      : writeYears(first, second, yearsOf(context, ends, stands));
  const text =
    out === null
      ? null
      : writeZone(
          context,
          out,
          [utcMs(stands[0][0]), utcMs(stands[0][1])],
          a,
          b,
        );
  // What cannot be written short is printed in full.
  return text ?? joinedParts(context, a, b);
}
