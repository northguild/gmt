import type { IsoMonthRangeContext, IsoMonthReader } from "./isoMonthNames";
import { localTime } from "./repairedFormatter";
import {
  type FallbackTemplate,
  fallbackTemplate,
  joinFallback,
} from "./rangeFallback";
import { rangeHooks } from "./rangeHooks";

/*
 * D39: a range of an ISO 8601 calendar formatter with its month names (`isoMonthNames.ts`).
 *
 * The engine's range loses the same names. Its own shortened layout is kept only where the engine
 * proves the places of the names: its range is the two single texts around a joiner, or its
 * narrow-month range, which is whole, is its range with the narrow months added. Every other range
 * is written as the two complete single texts, joined.
 */

const TIME_OPTIONS = [
  "hour",
  "minute",
  "second",
  "fractionalSecondDigits",
  "dayPeriod",
  "timeZoneName",
  "timeStyle",
] as const;

/** The options that give a range its times. */
const showsTime = (options: Intl.DateTimeFormatOptions): boolean =>
  options.dateStyle !== undefined
    ? options.timeStyle !== undefined
    : TIME_OPTIONS.some((key) => options[key] !== undefined);

/** The engine's range with the week-year repaired, or `null` when the year guard has none. */
const checkedRange = (
  formatter: Intl.DateTimeFormat,
  options: Intl.DateTimeFormatOptions,
  startMs: number,
  endMs: number,
): string | null =>
  rangeHooks()?.checked(formatter, options, startMs, endMs) ?? null;

const DIGITS = /^\p{Nd}+$/u;

// The Chinese decimal digits are letters or letter numbers to Unicode, not digits.
const HANIDEC_RUNS = /[〇一二三四五六七八九]+/g;

const monthOf = (parts: Intl.DateTimeFormatPart[]): string =>
  parts.find((part) => part.type === "month")?.value ?? "";

const tokensOf = (text: string): string[] =>
  text.match(/\p{Nd}+|\P{Nd}+/gu) ?? [];

const spaced = (value: string): string => value.replace(/\s/g, " ");

/** One date's single text, read once: its runs, and the place and text of its month. */
interface Single {
  readonly tokens: readonly string[];
  readonly at: number;
  readonly name: string;
}

function singleOf(reader: IsoMonthReader, ms: number): Single | null {
  const tokens = tokensOf(reader.broken(ms));
  const found = reader.insertion(ms);
  return tokens.length === 0 || found === null
    ? null
    : { tokens, at: found[0], name: found[1] };
}

/**
 * The engine's side of a joined range with its month put where the single text has it, when the two
 * are one text: a range can pad an hour that the single text does not, so a number may differ by one
 * leading zero. `null` when they are two texts.
 */
function sideText(side: string, single: Single, zero: string): string | null {
  const ours = tokensOf(side);
  const theirs = single.tokens;
  if (ours.length !== theirs.length) {
    return null;
  }
  let inSide = 0;
  let inSingle = 0;
  let found: number | null = null;
  for (const [i, token] of ours.entries()) {
    const other = theirs[i];
    if (
      spaced(token) !== spaced(other) &&
      token !== zero + other &&
      zero + token !== other
    ) {
      return null;
    }
    if (found === null && single.at <= inSingle + other.length) {
      found = inSide + single.at - inSingle;
    }
    inSide += token.length;
    inSingle += other.length;
  }
  return found === null
    ? null
    : side.slice(0, found) + single.name + side.slice(found);
}

const zeros = new Map<string, string>();

// An `und` tag drops `-u-nu-` and writes an ASCII zero.
function zeroOf({ resolved }: IsoMonthRangeContext): string {
  const { numberingSystem } = resolved;
  let zero = zeros.get(numberingSystem);
  if (zero === undefined) {
    zero = new Intl.NumberFormat(`en-u-nu-${numberingSystem}`).format(0);
    zeros.set(numberingSystem, zero);
  }
  return zero;
}

/**
 * The locale's fallback joiner. The template reader knows a digit as a Unicode decimal, which the
 * Chinese ones are not: the joiner of the Latin digits is the same locale's.
 */
const joinerOf = ({
  resolved,
}: IsoMonthRangeContext): FallbackTemplate | null =>
  fallbackTemplate(resolved.locale, resolved.numberingSystem, "iso8601") ??
  fallbackTemplate(resolved.locale, "latn", "iso8601");

/** The offset in `text` where its first `count` runs end. */
const runsEnd = (runs: readonly string[], count: number): number =>
  runs.slice(0, count).join("").length;

/** A side of a range as its single text has it, and where it ends in the range. */
interface Side {
  readonly text: string;
  readonly end: number;
}

/** The longest start of `text` that is the single `x`: it ends inside the run of its last number. */
function firstSide(
  text: string,
  runs: readonly string[],
  x: Single,
  zero: string,
): Side | null {
  const shortest = runsEnd(runs, x.tokens.length - 1);
  for (let end = runsEnd(runs, x.tokens.length); end > shortest; end -= 1) {
    const side = sideText(text.slice(0, end), x, zero);
    if (side !== null) {
      return { text: side, end };
    }
  }
  return null;
}

/** The longest end of `text` that is the single `y` and starts after `after`. */
function lastSide(
  text: string,
  runs: readonly string[],
  y: Single,
  zero: string,
  after: number,
): { readonly text: string; readonly start: number } | null {
  const from = runs.length - y.tokens.length;
  const limit = runsEnd(runs, from + 1);
  for (
    let start = Math.max(after + 1, runsEnd(runs, from));
    start < limit;
    start += 1
  ) {
    const side = sideText(text.slice(start), y, zero);
    if (side !== null) {
      return { text: side, start };
    }
  }
  return null;
}

/** Whether `joiner` is the locale's fallback one, one kind of space or another. */
const isFallbackJoiner = (
  context: IsoMonthRangeContext,
  joiner: string,
): boolean => spaced(joiner) === spaced(joinerOf(context)?.joiner ?? "");

/**
 * The range that is the two engine single texts around a joiner, each month put into the engine's
 * own side of the text, or `null`. The sides are tried longest first, one for each run of the text.
 */
function joinedSingles(
  context: IsoMonthRangeContext,
  reader: IsoMonthReader,
  text: string,
  a: number,
  b: number,
): string | null {
  const x = singleOf(reader, a);
  const y = singleOf(reader, b);
  const runs = tokensOf(text);
  if (x === null || y === null || runs.length < x.tokens.length) {
    return null;
  }
  const zero = zeroOf(context);
  const first = firstSide(text, runs, x, zero);
  const last = first && lastSide(text, runs, y, zero, first.end);
  if (first === null || last === null) {
    return null;
  }
  const joiner = text.slice(first.end, last.start);
  // Another joiner means they are only the ends of a shortened layout, where an empty month's
  // separator can stand for the space a single text has there.
  return isFallbackJoiner(context, joiner)
    ? first.text + joiner + last.text
    : null;
}

/** An occurrence of a narrow month name in a range. */
type Hit = readonly [index: number, name: string];

function hitsOf(text: string, names: readonly string[]): Hit[] {
  const hits: Hit[] = [];
  for (const name of new Set(names)) {
    for (let i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + 1)) {
      hits.push([i, name]);
    }
  }
  return hits.sort((x, y) => x[0] - y[0]);
}

/** `text` without the hits, or `null` when two of them overlap. */
function without(text: string, hits: readonly Hit[]): string | null {
  let out = "";
  let at = 0;
  for (const [index, name] of hits) {
    if (index < at) {
      return null;
    }
    out += text.slice(at, index);
    at = index + name.length;
  }
  return out + text.slice(at);
}

/**
 * The engine's `text` with each date's month name at the places the hits have in the narrow range,
 * or `null` when a date with a month of its own would get no place.
 */
function namedAt(
  text: string,
  hits: readonly Hit[],
  narrow: readonly string[],
  names: readonly string[],
): string | null {
  const owners = hits.map(([, name], nth) =>
    narrow[0] === narrow[1] ? Math.min(nth, 1) : name === narrow[1] ? 1 : 0,
  );
  if (names[0] !== names[1] && new Set(owners).size < 2) {
    return null;
  }
  let out = "";
  let at = 0;
  let removed = 0;
  hits.forEach(([index, name], nth) => {
    out += text.slice(at, index - removed) + names[owners[nth]];
    at = index - removed;
    removed += name.length;
  });
  return out + text.slice(at);
}

/**
 * The engine's own range with its month names, where its narrow-month range proves their places:
 * taking one or two narrow months out of that range leaves this one, and every such choice gives
 * one text. `null` without that proof. `named` reads the names: a range that writes a day or a year
 * writes the month in the form it takes beside one, and any other in the form of the single texts.
 */
function fromNarrow(
  context: IsoMonthRangeContext,
  named: IsoMonthReader,
  text: string,
  a: number,
  b: number,
): string | null {
  const twin = context.narrow();
  const range = checkedRange(twin, context.options, a, b);
  const narrow = [a, b].map((ms) => monthOf(twin.formatToParts(ms)));
  if (range === null || narrow.includes("")) {
    return null;
  }
  // The engine writes a name in this place, also where the single text with a day counts the
  // month: the number stands only where the name holds it (`month 8`).
  const names = [a, b].map((ms) => {
    const beside = monthOf(named.parts(ms));
    if (!DIGITS.test(beside)) {
      return beside;
    }
    const alone = monthOf(context.reader.parts(ms));
    if (DIGITS.test(alone)) {
      return null;
    }
    return alone.includes(beside) ? beside : alone;
  });
  if (names.includes(null)) {
    return null;
  }
  const hits = hitsOf(range, narrow);
  const sets = hits.flatMap((hit, i) => [
    [hit],
    ...hits.slice(i + 1).map((other) => [hit, other]),
  ]);
  // The narrow layout can write another kind of space than the named one.
  const target = spaced(text);
  const found = new Set(
    sets.flatMap((set) => {
      const rest = without(range, set);
      return rest !== null && spaced(rest) === target
        ? [namedAt(text, set, narrow, names as string[])]
        : [];
    }),
  );
  found.delete(null);
  const [only] = found;
  return found.size === 1 ? (only as string) : null;
}

/** A number without its leading zeros. */
const bare = (context: IsoMonthRangeContext, value: string): string => {
  const zero = zeroOf(context);
  let at = 0;
  while (value.startsWith(zero, at) && at + zero.length < value.length) {
    at += zero.length;
  }
  return value.slice(at);
};

/** The numbers of the engine's range that its two single texts do not account for. */
function extraNumbers(
  context: IsoMonthRangeContext,
  text: string,
  a: number,
  b: number,
): ReadonlySet<string> {
  const run =
    context.resolved.numberingSystem === "hanidec" ? HANIDEC_RUNS : /\p{Nd}+/gu;
  const numbers = (of: string): string[] =>
    (of.match(run) ?? []).map((value) => bare(context, value));
  const left = numbers(context.reader.broken(a)).concat(
    numbers(context.reader.broken(b)),
  );
  return new Set(
    numbers(text).filter((value) => {
      const at = left.indexOf(value);
      if (at < 0) {
        return true;
      }
      left.splice(at, 1);
      return false;
    }),
  );
}

/**
 * Whether the engine's range writes a day with no month in a layout of its own. A range that is its
 * two single texts around a joiner has only what the singles have.
 */
function losesMonth(
  { formatter, reader }: IsoMonthRangeContext,
  text: string,
  a: number,
  b: number,
): boolean {
  const types = formatter.formatRangeToParts(a, b).map((part) => part.type);
  const whole = spaced(text);
  return (
    types.includes("day") &&
    !types.includes("month") &&
    !(
      whole.startsWith(spaced(reader.broken(a))) &&
      whole.endsWith(spaced(reader.broken(b)))
    )
  );
}

/**
 * Whether the engine's range writes a number of the `type` field that `other` asks for, which the
 * single texts do not have. With no range text (`extra` is `null`) nothing shows it does not.
 */
function writesExtra(
  context: IsoMonthRangeContext,
  extra: ReadonlySet<string> | null,
  other: Intl.DateTimeFormatOptions,
  type: string,
  a: number,
  b: number,
): boolean {
  // No number to account for: those fields' formatters are not built.
  if (extra === null || extra.size === 0) {
    return extra === null;
  }
  const reader = context.readerOf({ ...context.options, ...other });
  return reader
    .parts(a)
    .concat(reader.parts(b))
    .some((part) => part.type === type && extra.has(bare(context, part.value)));
}

/**
 * Whether the engine writes a day over two dates: only in a range of times, and it shows that it
 * does by a number the single texts do not have.
 */
const addsDay = (
  context: IsoMonthRangeContext,
  extra: ReadonlySet<string> | null,
  a: number,
  b: number,
): boolean =>
  showsTime(context.options) &&
  context.options.day === undefined &&
  writesExtra(context, extra, { day: "numeric" }, "day", a, b);

/** Whether a range of times brings a month that neither the options nor the formatter ask for. */
function addsMonth(
  context: IsoMonthRangeContext,
  text: string | null,
  a: number,
  b: number,
): boolean {
  const { options, resolved } = context;
  return (
    showsTime(options) &&
    options.month === undefined &&
    resolved.month === undefined &&
    text !== null &&
    losesMonth(context, text, a, b)
  );
}

/**
 * The date fields a range adds to its options: the engine writes the day of a range of times over
 * two dates, and the year where its own range writes one, or where the two dates differ in it beside
 * a day or a time. A month alone takes no year: `Dec – Mar`.
 */
function addedFields(
  context: IsoMonthRangeContext,
  text: string | null,
  a: number,
  b: number,
): Intl.DateTimeFormatOptions {
  const { options, resolved } = context;
  const x = localTime(a, resolved.timeZone);
  const y = localTime(b, resolved.timeZone);
  const added: Intl.DateTimeFormatOptions = {};
  if (
    options.dateStyle !== undefined ||
    x.toPlainDate().equals(y.toPlainDate())
  ) {
    return added;
  }
  // With no range text the day is added: nothing shows which of the two the engine writes.
  const extra = text === null ? null : extraNumbers(context, text, a, b);
  if (addsDay(context, extra, a, b)) {
    added.day = "numeric";
  }
  if (
    options.year === undefined &&
    ((x.year !== y.year && (options.day !== undefined || showsTime(options))) ||
      writesExtra(context, extra, { year: "numeric" }, "year", a, b))
  ) {
    added.year = "numeric";
  }
  if (addsMonth(context, text, a, b)) {
    added.month = "short";
  }
  return added;
}

/** A single text without its time zone name. */
const unzoned = (parts: Intl.DateTimeFormatPart[]): string =>
  parts
    .filter((part) => part.type !== "timeZoneName")
    .map((part) => part.value)
    .join("");

/** The reader of the options with the date fields a range adds, or `null` when it adds none. */
function datedReader(
  context: IsoMonthRangeContext,
  added: Intl.DateTimeFormatOptions,
): IsoMonthReader | null {
  return Object.keys(added).length === 0
    ? null
    : context.readerOf({ ...context.options, ...added });
}

/** The year of each date in the zone of the formatter. */
const yearsOf = (
  { resolved }: IsoMonthRangeContext,
  a: number,
  b: number,
): readonly [number, number] => [
  localTime(a, resolved.timeZone).year,
  localTime(b, resolved.timeZone).year,
];

/**
 * Whether two dates that print one single text print it once. A month alone writes no year, so the
 * same month of two years stands twice: `March – March` (ECMA-402 PartitionDateTimeRangePattern
 * compares the fields down to the last one the pattern has).
 */
function printsOnce(
  context: IsoMonthRangeContext,
  a: number,
  b: number,
): boolean {
  const [from, to] = yearsOf(context, a, b);
  return from === to;
}

/**
 * The two complete single texts of a range, joined. They print once when they are one text of one
 * year, and when they differ in the zone name alone and the engine's range is the start by itself.
 */
function completeRange(
  context: IsoMonthRangeContext,
  text: string | null,
  a: number,
  b: number,
): string {
  const added = addedFields(context, text, a, b);
  const reader = datedReader(context, added) ?? context.reader;
  const first = reader.format(a);
  const last = reader.format(b);
  const one =
    printsOnce(context, a, b) &&
    (first === last ||
      (text === context.reader.broken(a) &&
        unzoned(reader.parts(a)) === unzoned(reader.parts(b))));
  if (one) {
    return first;
  }
  const template = joinerOf(context);
  return template === null || first === "" || last === ""
    ? ""
    : joinFallback(template, first, last);
}

/**
 * Whether the engine's range writes the month of each date as its single text does, a number or a
 * narrow letter: every other field's numbers and words are counted off first.
 */
function writesBothMonths(
  context: IsoMonthRangeContext,
  text: string,
  a: number,
  b: number,
): boolean {
  const runs = (of: string): string[] =>
    (of.match(/\p{Nd}+|[\p{L}\p{M}]+/gu) ?? []).map((run) =>
      bare(context, run),
    );
  const left = runs(text);
  const take = (value: string): boolean => {
    const at = left.indexOf(value);
    if (at >= 0) {
      left.splice(at, 1);
    }
    return at >= 0;
  };
  // A range of times adds the day and the year: the singles with them, so that neither number is
  // read as a month.
  const reader = showsTime(context.options)
    ? context.readerOf({ ...context.options, day: "numeric", year: "numeric" })
    : context.reader;
  const singles = [a, b].map((ms) => reader.parts(ms));
  for (const parts of singles) {
    for (const part of parts) {
      if (part.type !== "month" && part.type !== "literal") {
        runs(part.value).forEach(take);
      }
    }
  }
  // A single with no month at all has lost its name.
  return singles.every(
    (parts) => monthOf(parts) !== "" && runs(monthOf(parts)).every(take),
  );
}

/**
 * Whether the range has an era name to print or a month name the single dates lack. This calendar
 * names an era only when a narrow one is asked, before year 1. The engine writes a month name for a
 * numeric or narrow month across the eras of the proleptic calendar, or across years where an era
 * is asked.
 */
function needsSingles(
  context: IsoMonthRangeContext,
  text: string,
  a: number,
  b: number,
): boolean {
  const { era, month } = context.options;
  const [from, to] = yearsOf(context, a, b);
  if (era === "narrow" && (from < 1 || to < 1)) {
    return true;
  }
  return (
    !context.named &&
    month !== undefined &&
    (from < 1 !== to < 1 || (era !== undefined && from !== to)) &&
    !writesBothMonths(context, text, a, b)
  );
}

/** The context of the same range written with other options. */
const withOptions = (
  context: IsoMonthRangeContext,
  options: Intl.DateTimeFormatOptions,
): IsoMonthRangeContext => ({
  ...context,
  options,
  reader: context.readerOf(options),
});

/** The joined singles of a range that needs what only they can write. */
function singlesRange(
  context: IsoMonthRangeContext,
  text: string,
  a: number,
  b: number,
): string {
  const { options } = context;
  // Where the engine writes a name the singles lack, it writes a short one.
  const named =
    context.named || options.era === "narrow"
      ? context
      : withOptions(context, { ...options, month: "short" });
  return completeRange(named, text, a, b);
}

/**
 * The engine's own range of a formatter that writes no month name. A narrow year and month range of
 * one year can print the start alone (`2024 1`), and the engine prints once two dates that differ
 * in the zone name alone.
 */
function unnamedRange(
  context: IsoMonthRangeContext,
  text: string,
  a: number,
  b: number,
): string {
  const { reader } = context;
  return text === reader.format(a) &&
    unzoned(reader.parts(a)) !== unzoned(reader.parts(b))
    ? completeRange(context, text, a, b)
    : text;
}

/**
 * The engine's range with its month names put back, else the two singles joined. `dated` reads the
 * fields the range adds; a month it brings is a name the single dates lack.
 */
function namedRange(
  context: IsoMonthRangeContext,
  dated: IsoMonthReader | null,
  bringsMonth: boolean,
  text: string,
  a: number,
  b: number,
): string {
  const { reader } = context;
  const beside =
    dated !== null &&
    (bringsMonth || extraNumbers(context, text, a, b).size > 0)
      ? dated
      : reader;
  return (
    joinedSingles(context, reader, text, a, b) ??
    (dated && joinedSingles(context, dated, text, a, b)) ??
    fromNarrow(context, beside, text, a, b) ??
    completeRange(context, text, a, b)
  );
}

/**
 * The range text of an affected ISO 8601 formatter.
 *
 * @example isoMonthRangeText(context, Date.UTC(2024, 1, 3), Date.UTC(2024, 1, 24)) // "2024 February 3–24"
 */
export function isoMonthRangeText(
  context: IsoMonthRangeContext,
  startMs: number,
  endMs: number,
): string {
  const { formatter, options, reader } = context;
  const text = checkedRange(formatter, options, startMs, endMs);
  // The year guard reads a year beside the names, so without them it can have no range for a range
  // the singles can write.
  if (text === null) {
    return completeRange(context, text, startMs, endMs);
  }
  if (needsSingles(context, text, startMs, endMs)) {
    return singlesRange(context, text, startMs, endMs);
  }
  const first = reader.format(startMs);
  const same = first === reader.format(endMs);
  const added = addedFields(context, text, startMs, endMs);
  const dated = datedReader(context, added);
  // One single text for both dates, with no date field to add: it prints once.
  if (same && dated === null && printsOnce(context, startMs, endMs)) {
    return first;
  }
  const bringsMonth = !context.named && added.month !== undefined;
  return context.named || bringsMonth
    ? namedRange(context, dated, bringsMonth, text, startMs, endMs)
    : unnamedRange(context, text, startMs, endMs);
}
