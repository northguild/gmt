import type { IsoMonthRangeContext, IsoMonthReader } from "./isoMonthNames";
import { joinedTexts, localTime } from "./rangeAddedText";
import { rangeHooks } from "./rangeHooks";

/*
 * D39: a range of an ISO 8601 calendar formatter with its month names (`isoMonthNames.ts`).
 *
 * The engine's range loses the same names. A range of dates is read from the engine's narrow-month
 * range, which is whole, with each narrow month rewritten. A range that shows times is the engine's
 * own with the date's name put back where the single date has it.
 */

const TIME_OPTIONS = [
  "hour",
  "minute",
  "second",
  "fractionalSecondDigits",
  "dayPeriod",
  "timeZoneName",
  "timeStyle",
  "hourCycle",
  "hour12",
] as const;

/** The options that give a range its times (`hourCycle` and `hour12` alone give none). */
const showsTime = (options: Intl.DateTimeFormatOptions): boolean =>
  options.dateStyle !== undefined
    ? options.timeStyle !== undefined
    : TIME_OPTIONS.slice(0, 7).some((key) => options[key] !== undefined);

/** The engine's range with the week-year repaired, or `null` when the year guard has none. */
const checkedRange = (
  formatter: Intl.DateTimeFormat,
  options: Intl.DateTimeFormatOptions,
  startMs: number,
  endMs: number,
): string | null =>
  rangeHooks()?.checked(formatter, options, startMs, endMs) ?? null;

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
  const [at, name] = reader.insertion(ms) ?? [0, ""];
  return tokens.length === 0 ? null : { tokens, at, name };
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

/**
 * The range that is the two engine single texts around a joiner, each month put into the engine's
 * own side of the text, or `null`. The sides are tried longest first, one for each run of the text.
 */
function joinedSingles(
  text: string,
  reader: IsoMonthReader,
  a: number,
  b: number,
  zero: string,
): string | null {
  const x = singleOf(reader, a);
  const y = singleOf(reader, b);
  const runs = tokensOf(text);
  if (x === null || y === null || runs.length < x.tokens.length) {
    return null;
  }
  // A side has the runs of its single, so it ends inside the run of that number.
  const lengths = runs.map((run) => run.length);
  const upTo = (count: number): number =>
    lengths.slice(0, count).reduce((sum, length) => sum + length, 0);
  let first: string | null = null;
  let end = upTo(x.tokens.length);
  for (; first === null && end > upTo(x.tokens.length - 1); end -= 1) {
    first = sideText(text.slice(0, end), x, zero);
  }
  if (first === null) {
    return null;
  }
  end += 1;
  const from = runs.length - y.tokens.length;
  for (
    let start = Math.max(end + 1, upTo(from));
    start < upTo(from + 1);
    start += 1
  ) {
    const last = sideText(text.slice(start), y, zero);
    if (last !== null) {
      const joiner = text.slice(end, start);
      // A field between them means they are only the ends of a longer pattern.
      return /\p{Nd}/u.test(joiner) ? null : first + joiner + last;
    }
  }
  return null;
}

// An `und` tag drops `-u-nu-` and writes an ASCII zero.
const zeroOf = ({ resolved }: IsoMonthRangeContext): string =>
  new Intl.NumberFormat(`en-u-nu-${resolved.numberingSystem}`).format(0);

/** Readers asked for the date fields a range of times can add. */
function datedReaders(context: IsoMonthRangeContext): IsoMonthReader[] {
  const { options } = context;
  if (options.dateStyle !== undefined) {
    return [];
  }
  const day = options.day === undefined ? { day: "numeric" as const } : {};
  const year = options.year === undefined ? { year: "numeric" as const } : {};
  // A range across eras writes the era's place, though this calendar has no era name.
  const era =
    options.era === undefined
      ? [{ ...day, ...year, era: "short" as const }]
      : [];
  return [day, { ...day, ...year }, year, ...era]
    .filter((added) => Object.keys(added).length > 0)
    .map((added) => context.readerOf({ ...options, ...added }));
}

const bare = (text: string): string =>
  text.normalize("NFD").replace(/\p{Mn}/gu, "");

/** Whether the engine's range already names the month, as some range patterns do. */
function namesMonth(
  context: IsoMonthRangeContext,
  text: string,
  ms: number,
): boolean {
  const plain = bare(text);
  return (["long", "short"] as const).some((width) =>
    [false, true].some((alone) => {
      const name = context.nameOf(width, alone, ms);
      return (
        name !== undefined &&
        !/^\p{Nd}+$/u.test(name) &&
        plain.includes(bare(name))
      );
    }),
  );
}

/** Put the month back into a time range that writes the date once, after its times. */
function afterTimes(
  context: IsoMonthRangeContext,
  text: string,
  ms: number,
): string | null {
  const name = context.reader.insertion(ms)?.[1];
  // The range opens with the separator that followed the empty month.
  if (/^[\s,،]/u.test(text) && name !== undefined) {
    return name + text;
  }
  if (context.options.dateStyle !== undefined) {
    return null;
  }
  const dateOptions = { ...context.options };
  for (const key of TIME_OPTIONS) {
    delete dateOptions[key];
  }
  const date = context.readerOf(dateOptions);
  const broken = date.broken(ms);
  const whole = date.format(ms);
  if (broken.trim() !== "" && broken !== whole && text.endsWith(broken)) {
    return text.slice(0, -broken.length) + whole;
  }
  return /\s$/u.test(text) && name !== undefined ? text + name : null;
}

/** Put the month back into `text` at the start or end, as one of the single texts has it. */
function asInSingle(
  reader: IsoMonthReader,
  text: string,
  ms: number,
): string | null {
  const found = reader.insertion(ms);
  if (found === null) {
    return null;
  }
  const [at, name] = found;
  const single = reader.broken(ms);
  const insert = (index: number): string =>
    text.slice(0, index) + name + text.slice(index);
  if (at === 0 && /^[^\p{L}\p{N}]/u.test(text)) {
    return name + text;
  }
  if (
    text.startsWith(single.slice(0, at)) &&
    (at > 0 || text.startsWith(single))
  ) {
    return insert(at);
  }
  return at > 0 && text.endsWith(single.slice(at))
    ? insert(text.length - (single.length - at))
    : null;
}

/**
 * How much of the single text places the month, closest first: through the field after the month,
 * up to that field where the range writes another one there, or the field before alone where the
 * range punctuates the two apart differently.
 */
const PLACINGS = ["throughNext", "toNext", "before"] as const;

/**
 * Put the month back between the fields either side of it in the single text, wherever the range
 * writes them. `last` looks from the end, where the range's second date is.
 */
function fillHole(
  reader: IsoMonthReader,
  text: string,
  ms: number,
  last: boolean,
  placing: (typeof PLACINGS)[number],
): string | null {
  const found = reader.insertion(ms);
  if (found === null) {
    return null;
  }
  const [at, name] = found;
  const parts = reader.parts(ms);
  const month = parts.findIndex((part) => part.type === "month");
  let low = month - 1;
  while (low > 0 && parts[low].type === "literal") {
    low -= 1;
  }
  let next = month + 1;
  while (next < parts.length && parts[next].type === "literal") {
    next += 1;
  }
  const lengthTo = (end: number): number =>
    parts.slice(0, end).reduce((sum, part) => sum + part.value.length, 0);
  const start = lengthTo(Math.max(low, 0));
  const end =
    placing === "before"
      ? at
      : lengthTo(placing === "toNext" ? next : next + 1) - name.length;
  const around = reader.broken(ms).slice(start, end);
  if (at === 0 || around.trim() === "" || !text.includes(around)) {
    return null;
  }
  const index =
    (last ? text.lastIndexOf(around) : text.indexOf(around)) + at - start;
  // The field before alone places the month only at a gap: a word there can be the name.
  return placing === "before" && !/^[\s\p{P}]/u.test(text.slice(index))
    ? null
    : text.slice(0, index) + name + text.slice(index);
}

/** The closest placing of one date's month that any of the readers finds, or `null`. */
function firstFill(
  readers: readonly IsoMonthReader[],
  text: string,
  ms: number,
  last: boolean,
): string | null {
  for (const placing of PLACINGS) {
    for (const reader of readers) {
      const filled = fillHole(reader, text, ms, last, placing);
      if (filled !== null) {
        return filled;
      }
    }
  }
  return null;
}

/**
 * The range with the month of each of its two dates put back, or `null` when neither is found. One
 * day has one month to put back.
 */
function bothDates(
  context: IsoMonthRangeContext,
  readers: readonly IsoMonthReader[],
  text: string,
  a: number,
  b: number,
): string | null {
  const { timeZone } = context.resolved;
  const sameDay = localTime(a, timeZone)
    .toPlainDate()
    .equals(localTime(b, timeZone).toPlainDate());
  let out = text;
  for (const [nth, ms] of (sameDay ? [a] : [a, b]).entries()) {
    out = firstFill(readers, out, ms, nth > 0) ?? out;
  }
  return out === text ? null : out;
}

/** A range that shows times. */
function timeRange(
  context: IsoMonthRangeContext,
  text: string,
  a: number,
  b: number,
): string {
  const more = datedReaders(context);
  for (const reader of more) {
    const joined = joinedSingles(text, reader, a, b, zeroOf(context));
    if (joined !== null) {
      return joined;
    }
  }
  const found = fromNarrow(context, text, a, b);
  if (found?.exact === true && !found.lost) {
    return found.text;
  }
  const filled = bothDates(context, [context.reader, ...more], text, a, b);
  if (filled !== null) {
    return filled;
  }
  if (namesMonth(context, text, a)) {
    return text;
  }
  const rewritten = afterTimes(context, text, a);
  if (rewritten !== null) {
    return rewritten;
  }
  for (const reader of [context.reader, ...more]) {
    const placed = asInSingle(reader, text, a);
    if (placed !== null) {
      return placed;
    }
  }
  return text;
}

/** An occurrence of a month in a range: its index, its text, and whether it is the end's. */
type Hit = readonly [index: number, name: string, end?: boolean];

/** The narrow month names in `text` that are not part of a longer word or number. */
function wordHits(text: string, hits: Hit[]): Hit[] {
  return hits.filter(([index, name]) => {
    const before = /(?!\p{sc=Han})[\p{L}\p{M}\p{N}]$/u;
    const after = /^(?!\p{sc=Han})[\p{L}\p{M}\p{N}]/u;
    const end = index + name.length;
    return (
      !before.test(text.slice(Math.max(0, index - 2), index)) &&
      !after.test(text.slice(end, end + 2))
    );
  });
}

type Field = Intl.DateTimeFormatPart;

const fieldsOf = (parts: Intl.DateTimeFormatPart[]): Field[] =>
  parts.filter((part) => part.type !== "literal");

/** Where `value` stands in `text` from `from` on. */
function placesOf(text: string, value: string, from: number): number[] {
  const out: number[] = [];
  for (
    let i = text.indexOf(value, from);
    i >= 0;
    i = text.indexOf(value, i + 1)
  ) {
    out.push(i);
  }
  return out;
}

/**
 * The months of a range read from the fields of its two dates, in the order an interval pattern
 * writes them: the start's fields then the end's, a field the two share left out of the end where
 * it leads and out of the start where it trails, and no number left unexplained. So a year that is
 * the same digits as a month is never read as one, and a month written against its day is still
 * read. `null` unless exactly one reading exists.
 */
function fieldHits(
  text: string,
  first: Field[],
  second: Field[],
): Hit[] | null {
  if (first.length !== second.length) {
    return null;
  }
  const differs = first.flatMap((field, i) =>
    field.value === second[i].value ? [] : [i],
  );
  const lead = differs[0] ?? first.length;
  const trail = differs[differs.length - 1] ?? -1;
  const fields = [...first, ...second];
  const mayBeLeftOut = (i: number): boolean =>
    i < first.length ? i > trail : i - first.length < lead;
  const readings = new Map<string, Hit[]>();
  const read = (i: number, from: number, hits: Hit[]): void => {
    if (readings.size > 1) {
      return;
    }
    if (i === fields.length) {
      if (!/\p{Nd}/u.test(text.slice(from))) {
        readings.set(JSON.stringify(hits), hits);
      }
      return;
    }
    const { type, value } = fields[i];
    if (mayBeLeftOut(i)) {
      read(i + 1, from, hits);
    }
    for (const at of placesOf(text, value, from)) {
      if (/\p{Nd}/u.test(text.slice(from, at))) {
        return;
      }
      const found: Hit[] =
        type === "month"
          ? [...hits, [at, value, i >= first.length] as const]
          : hits;
      read(i + 1, at + value.length, found);
    }
  };
  read(0, 0, []);
  const [only] = readings.values();
  return readings.size === 1 ? only : null;
}

type Dates = readonly [first: Field[], second: Field[]];

/** The fields of the two dates of a range. */
const datesOf = (
  formatter: Intl.DateTimeFormat,
  a: number,
  b: number,
): Dates => [
  fieldsOf(formatter.formatToParts(a)),
  fieldsOf(formatter.formatToParts(b)),
];

/**
 * Which occurrences in the narrow range are its months: read from the fields, or, where the range
 * writes a field another way than a single date does, those whose removal leaves the engine's named
 * range, which has none. `exact` says that removal gives the engine's range.
 */
function monthHits(
  narrow: string,
  emptied: string,
  [first, second]: Dates,
  withYear: () => Dates | null,
): { readonly hits: Hit[]; readonly exact: boolean } {
  // The named layout can write another kind of space than the narrow one.
  const target = spaced(emptied);
  const without = (set: Hit[]): string | null => {
    let out = "";
    let at = 0;
    for (const [index, name] of set) {
      if (index < at) {
        return null;
      }
      out += narrow.slice(at, index);
      at = index + name.length;
    }
    return spaced(out + narrow.slice(at));
  };
  const dated = (): Hit[] | null => {
    const more = withYear();
    return more === null ? null : fieldHits(narrow, ...more);
  };
  const read = fieldHits(narrow, first, second) ?? dated();
  if (read !== null) {
    return { hits: read, exact: without(read) === target };
  }
  const names = [first, second].map(monthOf);
  // A month that is digits cannot be told from another number by its text.
  if (names.some((name) => /\p{Nd}/u.test(name))) {
    return { hits: [], exact: false };
  }
  const hits: Hit[] = [];
  for (const name of new Set(names)) {
    for (
      let i = narrow.indexOf(name);
      i >= 0;
      i = narrow.indexOf(name, i + 1)
    ) {
      hits.push([i, name]);
    }
  }
  hits.sort((x, y) => x[0] - y[0]);
  for (let i = 0; i < hits.length; i += 1) {
    for (let j = i + 1; j < hits.length; j += 1) {
      if (without([hits[i], hits[j]]) === target) {
        return { hits: [hits[i], hits[j]], exact: true };
      }
    }
  }
  const single = hits.find((hit) => without([hit]) === target);
  return single === undefined
    ? { hits: wordHits(narrow, hits), exact: false }
    : { hits: [single], exact: true };
}

/**
 * The engine's narrow-month range with each narrow month rewritten. `exact` says the narrow range
 * without those months is the engine's named range, character for character.
 */
function fromNarrow(
  context: IsoMonthRangeContext,
  text: string,
  a: number,
  b: number,
): {
  readonly text: string;
  readonly short: string;
  readonly exact: boolean;
  /** Two different months of which only one was found. */
  readonly lost: boolean;
} | null {
  const narrow = context.narrow();
  const short = checkedRange(narrow, context.options, a, b);
  const dates = datesOf(narrow, a, b);
  const [first, second] = dates;
  const narrowNames = [first, second].map(monthOf);
  if (short === null || narrowNames.includes("")) {
    return null;
  }
  const names = [a, b].map((ms) => monthOf(context.reader.parts(ms)));
  const { hits, exact } = monthHits(short, text, dates, () => {
    const dated = context.datedNarrow();
    return dated === null ? null : datesOf(dated, a, b);
  });
  // Where the layouts agree, the names go into the engine's own text; else into the narrow one.
  const base = exact ? text : short;
  let out = "";
  let at = 0;
  let removed = 0;
  hits.forEach(([index, name, isEnd], nth) => {
    const end =
      isEnd ??
      (narrowNames[0] === narrowNames[1] ? nth > 0 : name === narrowNames[1]);
    const from = exact ? index - removed : index;
    out += base.slice(at, from) + names[end ? 1 : 0];
    at = exact ? from : from + name.length;
    removed += name.length;
  });
  return {
    text: out + base.slice(at),
    short,
    exact,
    lost:
      hits.length === 0 ||
      (narrowNames[0] !== narrowNames[1] &&
        hits.length < 2 &&
        names[0] !== names[1]),
  };
}

const unspaced = (text: string): string => text.replace(/\s/g, "");

/** A range that shows dates only. */
function dateRange(
  context: IsoMonthRangeContext,
  text: string,
  a: number,
  b: number,
): string | null {
  const found = fromNarrow(context, text, a, b);
  if (found === null) {
    return text;
  }
  const first = context.reader.format(a);
  if (
    first === context.reader.format(b) &&
    found.short === context.narrow().format(a)
  ) {
    return first;
  }
  if (found.lost) {
    return joinedTexts(
      context.resolved,
      "iso8601",
      first,
      context.reader.format(b),
    );
  }
  // The narrow layout can space the text apart from the engine's own: keep the engine's.
  const filled = found.exact
    ? null
    : bothDates(context, [context.reader], text, a, b);
  return filled !== null && unspaced(filled) === unspaced(found.text)
    ? filled
    : found.text;
}

/**
 * Whether the engine adds an era's month name to a range of a numeric or narrow month: across the
 * eras of the proleptic calendar, or across years where an era is asked.
 */
function addsName(
  { options, resolved }: IsoMonthRangeContext,
  a: number,
  b: number,
): boolean {
  const from = localTime(a, resolved.timeZone).year;
  const to = localTime(b, resolved.timeZone).year;
  return (
    options.month !== undefined &&
    (from < 1 !== to < 1 || (options.era !== undefined && from !== to))
  );
}

/**
 * A range whose single texts write no month name. The engine writes one where it adds an era. A
 * narrow year and month range of one year can print the start alone (`2024 1` for January to
 * June): the two single texts are joined.
 */
function unnamedRange(
  context: IsoMonthRangeContext,
  text: string,
  a: number,
  b: number,
): string {
  const { reader, resolved } = context;
  const first = reader.format(a);
  const last = reader.format(b);
  if (text === first && first !== last) {
    return joinedTexts(resolved, "iso8601", first, last);
  }
  if (!addsName(context, a, b)) {
    return text;
  }
  // A single date without the narrow month has the short name the era adds to the range.
  const { options } = context;
  const readers = datedReaders(
    options.month === "narrow" && resolved.month === undefined
      ? { ...context, options: { ...options, month: "short" } }
      : context,
  );
  return bothDates(context, readers, text, a, b) ?? text;
}

/**
 * The range text of an affected ISO 8601 formatter, or `null` when the year guard has no range.
 *
 * @example isoMonthRangeText(context, Date.UTC(2024, 1, 3), Date.UTC(2024, 1, 24)) // "2024 February 3–24"
 */
export function isoMonthRangeText(
  context: IsoMonthRangeContext,
  startMs: number,
  endMs: number,
): string | null {
  const { formatter, options, reader } = context;
  const text = checkedRange(formatter, options, startMs, endMs);
  if (text === null) {
    return null;
  }
  const joined = joinedSingles(text, reader, startMs, endMs, zeroOf(context));
  if (joined !== null) {
    return joined;
  }
  if (!context.named) {
    return unnamedRange(context, text, startMs, endMs);
  }
  return showsTime(options)
    ? timeRange(context, text, startMs, endMs)
    : dateRange(context, text, startMs, endMs);
}
