/**
 * What Lunar Calendars Compared says about a year and where to go next: the sentence under the
 * jump buttons (and in the plates' status), the caption under each button, and the widest text
 * each can hold. One module writes every word, so the strip, the captions and the sentence read
 * the same facts and cannot disagree. No DOM and no library call: it reads a `ComparedYear` and
 * the nearest years the scan found.
 *
 * The years in the examples are examples; the code names none.
 */
import { SCANNING_TEXT } from "~/widgets/families/calendrical/scan-lanes";
import type { ComparedYear, StripKind } from "./lunar-calendars-compared";
import type { NearYear } from "./lunar-calendars-compared-scan";
import { refusedSentence } from "./calendrical-text";

/** The nearest differing year each way; `null` while the scan has not read them. */
export interface Near {
  previous: NearYear | null;
  next: NearYear | null;
}

/** The years the strip shows. */
interface StripRange {
  min: number;
  max: number;
}

/** The words for what differs in a year, strongest first. */
export const KIND_WORDS: Record<Exclude<StripKind, "none">, string> = {
  newYear: "Year start differs",
  leap: "leap month differs",
  month: "a month start differs",
};

const NO_NEAR = "None in the strip";
const NO_SIGNAL = refusedSentence("year");
/** The longest year text a typed year can be, as the library prints it. */
const WIDEST_YEAR = "-275760";

const aDay = (n: number): string => (n === 1 ? "a day" : `${n} days`);

/** "2030: Year start differs", or the none text; blank while the scan runs. */
export function captionOf(near: NearYear | null, scanned: boolean): string {
  if (!scanned) return "";
  return near === null ? NO_NEAR : `${near.year}: ${KIND_WORDS[near.kind]}`;
}

/** What the sentence about a year reads: its kinds and the stretches of days that differ. */
interface YearFacts {
  kinds: ComparedYear["kinds"];
  /** How many stretches of days differ, and the longest one's length. */
  stretches: number;
  longest: number;
}

const factsOf = (model: ComparedYear): YearFacts => ({
  kinds: model.kinds,
  stretches: model.stretches.length,
  longest: Math.max(0, ...model.stretches.map((s) => s.to - s.from + 1)),
});

/** The leap months and the month starts: the New Years are the plates' own sentence. */
function yearClause(f: YearFacts): string {
  const leap = f.kinds.leap
    ? "The leap months differ."
    : "The leap months agree.";
  if (!f.kinds.month) return leap;
  return f.stretches === 1
    ? `${leap} One month starts ${aDay(f.longest)} apart.`
    : `${leap} ${f.stretches} months start up to ${aDay(f.longest)} apart.`;
}

/** Where to go next: the nearest year later, else the nearest earlier, else nothing. */
function jumpClause(near: Near): string {
  if (near.next !== null) {
    return `The next year that differs is ${near.next.year}.`;
  }
  if (near.previous !== null) {
    return `The previous year that differs is ${near.previous.year}.`;
  }
  return "No other year in this strip differs.";
}

const outside = (year: string, range: StripRange): string =>
  `${year} is outside the years the strip shows, ${range.min} to ${range.max}.`;

/** What the sentence says for a year as typed, its model and the scan. */
export function sentenceOf(o: {
  typed: string;
  model: ComparedYear | null;
  near: Near | null;
  range: StripRange;
}): string {
  if (o.model === null) return NO_SIGNAL;
  if (o.model.year < o.range.min || o.model.year > o.range.max) {
    return outside(o.typed, o.range);
  }
  if (o.near === null) return SCANNING_TEXT;
  return `${yearClause(factsOf(o.model))} ${jumpClause(o.near)}`;
}

/**
 * The longest texts the lead and its captions can show, so their boxes hold still: every
 * sentence a year in the strip can read, each clause at its widest numbers, and the texts
 * outside the strip. Which of two sentences wraps to more lines differs by engine and font, so
 * the ghosts take every pairing of clauses rather than the one that looks longest.
 */
export function leadGhosts(range: StripRange): {
  sentence: string[];
  caption: string[];
} {
  const leaps = [false, true];
  const stretches = [0, 1, 12];
  const nears: Near[] = [
    { previous: null, next: { year: range.max, kind: "leap" } },
    { previous: { year: range.min, kind: "leap" }, next: null },
    { previous: null, next: null },
  ];
  const years = leaps.flatMap((leap) =>
    stretches.flatMap((n) =>
      nears.map(
        (near) =>
          `${yearClause({ kinds: { newYear: false, leap, month: n > 0 }, stretches: n, longest: 59 })} ${jumpClause(near)}`,
      ),
    ),
  );
  return {
    sentence: [...years, outside(WIDEST_YEAR, range), NO_SIGNAL, SCANNING_TEXT],
    caption: [
      captionOf({ year: range.max, kind: "leap" }, true),
      captionOf({ year: range.min, kind: "leap" }, true),
      captionOf(null, true),
    ],
  };
}
