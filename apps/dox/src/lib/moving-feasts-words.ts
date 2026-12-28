/**
 * Moving Feasts: every sentence the page builds from values, and the widest of each, which the
 * view reserves room for. No DOM.
 */
import { outsideSentence } from "./calendrical-text";
import { MAX_RULES } from "./holiday-codec";
import { NO_SIGNAL_TEXT, YEAR_MAX, YEAR_MIN } from "./holiday-rule-builder";
import { monthName, weekdayLong } from "./holiday-widgets";
import {
  ORDINAL_VALUES,
  YEAR_HIGHEST,
  YEAR_LOWEST,
  yearOfDate,
  yearOutside,
} from "./moving-feasts-state";
import { yearNumber } from "./year-input";

const POSITIVE_WORDS = ["first", "second", "third", "fourth", "fifth"];
const COUNT_WORDS = ["no", "one", "two", "three", "four", "five"];

/** An ordinal as a phrase: `3` is "third", `-1` is "last", `-2` is
 *  "second-last". */
function ordinalWord(ordinal: string): string {
  if (ordinal === "last") return "last";
  const n = Number(ordinal);
  if (n > 0) return POSITIVE_WORDS[n - 1] ?? ordinal;
  if (n === -1) return "last";
  return `${POSITIVE_WORDS[-n - 1] ?? ordinal}-last`;
}

/** "−2", "0", "+1": the offset as the labels write it. */
export function offsetText(offset: number): string {
  if (offset === 0) return "0";
  return offset > 0 ? `+${offset}` : `−${-offset}`;
}

export function plural(count: number, word: string): string {
  return count === 1 ? word : `${word}s`;
}

// ---------------------------------------------------------------------------
// The note under the Easter grid
// ---------------------------------------------------------------------------

/** The two sentences the Apart plate's line can say, which side the Julian date falls on. */
export const APART_SIDES = [
  "Julian after Gregorian",
  "Julian before Gregorian",
] as const;

interface YearNoteInput {
  /** The year as typed. */
  year: string;
  taken: boolean;
  gregorian: string | null;
  julian: string | null;
  /** Dates the library returned that fall in another ISO year. */
  outside: number;
  /** Dates in this year in a month the grid cannot draw. */
  undrawn: number;
}

export const HINT_NO_OFFSET = "Toggle an offset first.";
export const HINT_TOO_MANY = `The Builder takes ${MAX_RULES} rules at most: toggle some offsets off, or pick one computus.`;
export const HINT_YEAR = `The Builder takes years ${YEAR_MIN} to ${YEAR_MAX}.`;
export const HINT_NO_YEAR = "Type a year the library places first.";

/** Every hint the hand-off line can show, so its slot holds the longest. */
export const HINT_SIZERS = [
  HINT_NO_OFFSET,
  HINT_NO_YEAR,
  HINT_TOO_MANY,
  HINT_YEAR,
];

export const NOTE_NOT_TAKEN = `${NO_SIGNAL_TEXT}: the library takes years ${YEAR_LOWEST} to ${YEAR_HIGHEST}.`;

export const NOTE_OUTSIDE = outsideSentence(YEAR_LOWEST, YEAR_HIGHEST);

/**
 * What the note under the Easter grid says, in words built from the values.
 * It names a plate whose date lies in another ISO year than the grid, a plate
 * the library did not place for a year it takes, and dates the grid does not
 * show. `""` when plates and grid agree.
 */
export function yearNote(i: YearNoteInput): string {
  if (!i.taken) {
    return yearOutside(yearNumber(i.year)) ? NOTE_OUTSIDE : NOTE_NOT_TAKEN;
  }
  const parts: string[] = [];
  const named: [string, string | null][] = [
    ["Gregorian", i.gregorian],
    ["Julian", i.julian],
  ];
  for (const [name, date] of named) {
    if (date === null) {
      parts.push(
        `easterSunday places no ${name} Easter for ${i.year} inside the range the library takes, but dates counted from neighbouring years can fall in ${i.year}.`,
      );
    } else if (yearOfDate(date) !== Number(i.year)) {
      parts.push(
        `The ${name} Easter of ${i.year} falls on ${date}, in another calendar year, and the grid shows the dates that fall in ${i.year}.`,
      );
    }
  }
  const hidden = i.outside + i.undrawn;
  if (hidden > 0) {
    parts.push(
      `${hidden} marked ${hidden === 1 ? "date falls" : "dates fall"} outside the months drawn for ${i.year}.`,
    );
  }
  return parts.join(" ");
}

/** The longest notes the line can show, so the note's slot holds that height. */
export function yearNoteSizers(): string[] {
  const edge = "+275760-09-13";
  const worst = yearNote({
    year: String(YEAR_LOWEST),
    taken: true,
    gregorian: edge,
    julian: edge,
    outside: 99,
    undrawn: 99,
  });
  const absent = yearNote({
    year: String(YEAR_LOWEST),
    taken: true,
    gregorian: null,
    julian: null,
    outside: 99,
    undrawn: 99,
  });
  return [worst, absent, NOTE_NOT_TAKEN, NOTE_OUTSIDE];
}

// ---------------------------------------------------------------------------
// Ordinal weekdays
// ---------------------------------------------------------------------------

/** Why a month has no such weekday, in words from the inputs. */
export function nthReason(
  ordinal: string,
  weekday: number,
  count: number,
): string {
  return count === 0
    ? "The library places no weekday in that year."
    : `This month has no ${ordinalWord(ordinal)} ${weekdayLong(weekday)} (${COUNT_WORDS[count] ?? count} ${plural(count, weekdayLong(weekday))}).`;
}

/**
 * The longest notes the line under the ordinal grid can show: the reason for
 * every ordinal and weekday a month can lack, with the NO SIGNAL lead the
 * mount writes, longest first. They are the note's sizers, so its slot holds
 * the height of the worst case at every width, derived from the same words.
 */
export function nthNoteSizers(): string[] {
  const texts = new Set<string>([`${NO_SIGNAL_TEXT}: ${nthReason("1", 1, 0)}`]);
  for (const ordinal of ORDINAL_VALUES) {
    for (let weekday = 1; weekday <= 7; weekday++) {
      // A month holds four or five of a weekday; the ordinal is missing from
      // the shorter ones.
      for (const count of [4, 5]) {
        texts.add(`${NO_SIGNAL_TEXT}: ${nthReason(ordinal, weekday, count)}`);
      }
    }
  }
  return [...texts].sort((a, b) => b.length - a.length).slice(0, 4);
}

/** The `count` longest of `words`, each word once. */
function longestWords(words: readonly string[], count: number): string[] {
  return [...new Set(words)]
    .sort((a, b) => b.length - a.length)
    .slice(0, count);
}

/**
 * The lines under the Date plate that can be the widest, for the room the plate
 * reserves. A line is an ordinal word, a weekday, a month and the year as typed,
 * and each part sets its own width, so the samples are every combination of the
 * three longest of each word with the year at both ends of the library's range,
 * written with the sign the field takes ("-271821", "+275760"). Letter count
 * ranks the words only roughly (an "m" is wider than an "i"), so three of each are
 * kept and the widest line is among them in any face.
 */
export function nthLineSamples(): string[] {
  const ordinals = longestWords(ORDINAL_VALUES.map(ordinalWord), 3);
  const weekdays = longestWords(
    Array.from({ length: 7 }, (_, d) => weekdayLong(d + 1)),
    3,
  );
  const months = longestWords(
    Array.from({ length: 12 }, (_, m) => monthName(m + 1)),
    3,
  );
  const years = [String(YEAR_LOWEST), `+${YEAR_HIGHEST}`];
  const texts: string[] = [];
  for (const year of years) {
    for (const ordinal of ordinals) {
      for (const weekday of weekdays) {
        for (const month of months) {
          texts.push(`${ordinal} ${weekday} of ${month} ${year}`);
        }
      }
    }
  }
  return texts;
}

/** The line under the Date plate: what was asked, from the inputs. */
export function nthSentence(
  year: string,
  month: number,
  weekday: number,
  ordinal: string,
): string {
  return `${ordinalWord(ordinal)} ${weekdayLong(weekday)} of ${monthName(month)} ${year}`;
}
