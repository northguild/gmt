import { type Locals, standRange, utcMs } from "./rangeAddedText";
import type { CutoverRangeContext } from "./rangeHooks";
import { writeZone } from "./rangeZoneName";
import { digitRuns, digitSetOf } from "./weekYearText";

/*
 * A range written from the engine's range of two stand-in dates, shared by the range halves of D25
 * and D37: the same months, days and times in later years, which the engine lays out as it lays
 * out the true dates. Two such pairs differ only in their years, which marks every year in the
 * text; each is then written as the true date's year, and the era and zone name as the true
 * dates'. It goes with the last of D25 and D37.
 *
 * The text alone is read: range parts can abort V8 (defect D23).
 */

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
 * The true year of a differing digit run and where it stands in it. `zu` writes the year beside a
 * numeric month with nothing between ("209212"), so the year may be only the run's start or end,
 * with the rest the same in `other`.
 */
function yearIn(
  run: string,
  other: string,
  spellings: Parameters<typeof yearFor>[1],
  set: ReturnType<typeof digitSetOf>,
): { words: string; year: string; from: number; to: number } | null {
  for (let size = run.length; size > 0; size--) {
    const end = run.length - size;
    if (other.endsWith(run.slice(size))) {
      const found = yearFor(run.slice(0, size), spellings, set);
      if (found !== null) return { ...found, from: 0, to: size };
    }
    if (other.startsWith(run.slice(0, end))) {
      const found = yearFor(run.slice(end), spellings, set);
      if (found !== null) return { ...found, from: end, to: run.length };
    }
  }
  return null;
}

/**
 * The text with each year of the stand-ins written as the true date's year, or `null` when a year
 * cannot be given to a date. A year is a digit run that differs in `other`, the same range of
 * another pair of stand-ins. It is `null` too where two dates of as many numbers have their years at
 * different places: the engine wrote the later one in another order (`ko` `3월 5일 ~ 4월 3년 7일`).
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
  let later = 0;
  for (let index = runs.length - 1; index >= 0; index--) {
    const run = runs[index]!;
    if (run.text === others[index]!.text) {
      continue;
    }
    if (later && runs.length % 2 === 0 && later - index !== runs.length / 2) {
      return null;
    }
    later = index;
    const found = yearIn(run.text, others[index]!.text, spellings, digits);
    if (found === null) {
      return null;
    }
    const at = run.start + found.from;
    const start = out.slice(0, at).endsWith(found.words)
      ? at - found.words.length
      : at;
    out = out.slice(0, start) + found.year + out.slice(run.start + found.to);
  }
  return out;
}

/**
 * Whether an era name can be part of another word: one or two Latin letters (the narrow `R`).
 */
const SHORT_LATIN = /^\p{Script=Latin}{1,2}$/u;

/**
 * The text with every occurrence of an era name replaced. A letter of another script beside a Latin
 * name is no part of its word (`yue` `S 4年至R 985年`).
 */
function replaceEra(text: string, name: string, era: string): string {
  return SHORT_LATIN.test(name)
    ? text.replace(
        new RegExp(`(?<!\\p{Script=Latin})${name}(?!\\p{Script=Latin})`, "gu"),
        () => era,
      )
    : text.replaceAll(name, () => era);
}

/** The eras of a range whose stand-ins may be of another era than the true dates (japanese). */
export interface StandEras {
  /** The other widths a range may write a stand-in's era in. */
  readonly names: (standMs: number) => readonly string[];
  /** The era of a true date whose single text prints none, or `undefined` when it has none. */
  readonly added: (ms: number) => string | undefined;
}

const NO_ERAS: StandEras = { names: () => [], added: () => undefined };

/**
 * The text with each stand-in's era name written as the true date's, or `null` when a stand-in
 * cannot take it: its single text has no era where the true date's has one, or the range writes
 * the era in a form that is not known. A range can also print an era no single of its options does
 * (`da` `4/3/6`, `04.03.6-05.03.6 Reiwa`), which is written as the true date's where the text holds
 * it. Only a japanese range can print stand-ins of an era that is not the true one.
 */
function writeEras(
  context: CutoverRangeContext,
  text: string,
  stand: Locals,
  trueMs: readonly [number, number],
  eras: StandEras,
): string | null {
  let out = text;
  const written: string[] = [];
  // A mark stands for each end's era until every name is read: `S.M.` holds the name `S`.
  const names: Record<string, string> = {};
  for (const [end, ms] of trueMs.entries()) {
    const standMs = utcMs(stand[end]!);
    const standing = partOf(context.twin().formatToParts(standMs), "era");
    const own = partOf(context.parts(ms), "era");
    const era = own ?? eras.added(ms);
    if (era === undefined || standing === era) {
      continue;
    }
    // Longest first, so that a short name never breaks a long one. A range may write an era
    // the single date does not.
    const forms = [...new Set([standing, ...eras.names(standMs)])]
      .filter((form): form is string => form !== undefined)
      .toSorted((x, y) => y.length - x.length);
    if (
      own === undefined &&
      !forms.some((form) => replaceEra(out, form, "") !== out)
    ) {
      continue;
    }
    // An era name that is also another part of a stand-in (`S`, Showa and September) cannot be
    // told apart from it.
    const damages = (part: Intl.DateTimeFormatPart): boolean =>
      part.type !== "era" &&
      forms.some((form) => replaceEra(part.value, form, "") !== part.value);
    if (
      !forms.length ||
      stand.some((each) =>
        context.twin().formatToParts(utcMs(each)).some(damages),
      )
    ) {
      return null;
    }
    const before = out;
    const mark = end ? "\uE001" : "\uE000";
    for (const form of forms) {
      out = replaceEra(out, form, mark);
    }
    // Two ends of one stand-in era: the first pass has already written both.
    if (out === before && !forms.some((form) => written.includes(form))) {
      return null;
    }
    written.push(...forms);
    names[mark] = era;
  }
  return out.replace(/[\uE000\uE001]/gu, (mark) => names[mark]!);
}

/**
 * The engine's range of the first stand-ins with the true dates' years, eras and zone name, or
 * `null` when one of them cannot be written.
 *
 * @param context the wrapper's state
 * @param stands two pairs of stand-ins that differ only in their years
 * @param trueMs the true start and end in epoch milliseconds
 * @param locals the true wall-clock times
 * @param eras the eras of stand-ins of another era than the true dates
 * @returns the text, or `null`
 *
 * @example writtenRange(context, [stand, other], [a, b], locals) // "December 29 – 31, 2092 BE"
 */
export function writtenRange(
  context: CutoverRangeContext,
  [stand, other]: readonly [Locals, Locals],
  trueMs: readonly [number, number],
  locals: Locals,
  eras: StandEras = NO_ERAS,
): string | null {
  const text = standRange(context, stand);
  const second = standRange(context, other);
  if (text === null || second === null) {
    return null;
  }
  const years = writeYears(context, text, second, stand, trueMs, locals);
  const out =
    years === null ? null : writeEras(context, years, stand, trueMs, eras);
  return out === null
    ? null
    : writeZone(
        context,
        out,
        [utcMs(stand[0]), utcMs(stand[1])],
        trueMs[0],
        trueMs[1],
      );
}
