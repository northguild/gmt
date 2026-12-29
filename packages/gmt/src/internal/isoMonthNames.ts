import { localTime } from "./repairedFormatter";
import { markRangeHandled, rangeHooks } from "./rangeHooks";
import { Temporal } from "./temporal";
import { isIsoMonthNameCompatNeeded } from "./temporalCompat/capabilities";

/*
 * D39: the month names of an ISO 8601 calendar formatter.
 *
 * The iso8601 calendar has the Gregorian months, and CLDR gives it no names of its own, so it
 * prints the locale's Gregorian ones. ICU 78 stops loading the calendar's symbols at its missing era
 * names (ICU-23262), and every month written as a name comes out empty: `2024  24`. The layout
 * stays the engine's iso8601 one. The place of the month is read from the same formatter asked for a
 * narrow month, which is unaffected, and the name from the host's own gregory formatter.
 *
 * A range is written by `isoMonthNamesRange.ts`, which `rangeRepairs.ts` installs. Removing D39
 * deletes both files and their two hook-ups (`formatterCache.ts`, `rangeFields.ts`).
 */

/** Builds an engine formatter without this repair. */
export type BuildFormatter = (
  locale: string,
  options: Intl.DateTimeFormatOptions,
) => Intl.DateTimeFormat;

/** One affected formatter, read with its month names put back. */
export interface IsoMonthReader {
  /** The engine's own text, from its parts: the month is missing. */
  readonly broken: (ms: number) => string;
  readonly parts: (ms: number) => Intl.DateTimeFormatPart[];
  readonly format: (ms: number) => string;
  /** The month name and its place in the text, or `null` when the engine prints the month. */
  readonly insertion: (ms: number) => readonly [number, string] | null;
}

/** The state the range half reads. */
export interface IsoMonthRangeContext {
  /** The engine formatter the wrapper stands in for. */
  readonly formatter: Intl.DateTimeFormat;
  readonly options: Intl.DateTimeFormatOptions;
  readonly resolved: Intl.ResolvedDateTimeFormatOptions;
  readonly reader: IsoMonthReader;
  /** Whether a single text writes the month as a name other than narrow. */
  readonly named: boolean;
  /** The same formatter asked for a narrow month, which the engine prints. */
  readonly narrow: () => Intl.DateTimeFormat;
  /** A reader of the same locale with other options. */
  readonly readerOf: (options: Intl.DateTimeFormatOptions) => IsoMonthReader;
}

export type MonthWidth = "long" | "short";

const MAX_NAME_FORMATTERS = 256;
const nameFormatters = new Map<string, Intl.DateTimeFormat>();
let nameFormattersBuiltWith: unknown;

const valueOf = (
  parts: Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes,
): string | undefined => parts.find((part) => part.type === type)?.value;

const textOf = (parts: Intl.DateTimeFormatPart[]): string =>
  parts.map((part) => part.value).join("");

const DIGITS = /^\p{Nd}+$/u;
const ASCII_DIGITS = /^[0-9]+$/;

type PartsOf = (
  tag: string,
  options: Intl.DateTimeFormatOptions,
) => Intl.DateTimeFormatPart[];

/** The parts of the locale's gregory formatters, one kept for each tag, zone and options. */
function gregoryParts(
  timeZone: string,
  build: BuildFormatter,
  ms: number,
): PartsOf {
  return (tag, options) => {
    if (nameFormattersBuiltWith !== Intl.DateTimeFormat) {
      nameFormatters.clear();
      nameFormattersBuiltWith = Intl.DateTimeFormat;
    }
    const key = JSON.stringify([tag, timeZone, options]);
    let formatter = nameFormatters.get(key);
    if (formatter === undefined) {
      if (nameFormatters.size >= MAX_NAME_FORMATTERS) {
        nameFormatters.clear();
      }
      formatter = build(tag, {
        numberingSystem: "latn",
        ...options,
        calendar: "gregory",
        timeZone,
      });
      nameFormatters.set(key, formatter);
    }
    return formatter.formatToParts(ms);
  };
}

const monthIn = (
  partsOf: PartsOf,
  tag: string,
  options: Intl.DateTimeFormatOptions,
): string | undefined => valueOf(partsOf(tag, options), "month");

const datedOptions = (width: MonthWidth): Intl.DateTimeFormatOptions => ({
  year: "numeric",
  month: width,
  day: "numeric",
});

const inDateOptions = (width: MonthWidth): Intl.DateTimeFormatOptions => ({
  weekday: "long",
  ...datedOptions(width),
});

/**
 * Whether a month part is a name of the calendar's data and not a number the pattern counts: a
 * number is written in the numbering system asked, and a name stays as it is. Dzongkha's short
 * December is `12`.
 */
function isName(
  partsOf: PartsOf,
  tag: string,
  options: Intl.DateTimeFormatOptions,
  value: string,
): boolean {
  return (
    !ASCII_DIGITS.test(value) ||
    monthIn(partsOf, tag, { ...options, numberingSystem: "arab" }) === value
  );
}

/** The month name standing alone. */
function standingName(
  partsOf: PartsOf,
  locale: string,
  width: MonthWidth,
): string | undefined {
  const read = (tag: string, options: Intl.DateTimeFormatOptions) =>
    monthIn(partsOf, tag, options);
  const alonePattern = partsOf(locale, { month: width });
  const standing = valueOf(alonePattern, "month");
  if (standing === undefined) {
    return undefined;
  }
  if (!DIGITS.test(standing)) {
    // Some locales' month-only pattern is the in-date form: ask for the month with its year.
    if (width === "long" && standing === read(locale, inDateOptions(width))) {
      const beside = read(locale, { year: "numeric", month: width });
      if (beside !== undefined && !DIGITS.test(beside)) {
        return beside;
      }
    }
    return standing;
  }
  // The locale writes a number: its language's standard name (`1月`).
  const { language, script } = new Intl.Locale(locale).maximize();
  const named = read(`${language}-${script}`, { month: width });
  return named === undefined || ASCII_DIGITS.test(named)
    ? textOf(alonePattern)
    : named;
}

type MonthNameReader = (
  width: MonthWidth,
  alone: boolean,
  ms: number,
) => string | undefined;

/** A month name as the locale's gregory calendar writes it, inside a date or standing alone. */
function monthNameReader(
  locale: string,
  timeZone: string,
  build: BuildFormatter,
): MonthNameReader {
  return (width, alone, ms) => {
    const partsOf = gregoryParts(timeZone, build, ms);
    if (!alone) {
      // Beside a weekday some patterns count the month; without one they name it.
      for (const options of [inDateOptions(width), datedOptions(width)]) {
        const inDate = monthIn(partsOf, locale, options);
        if (inDate !== undefined && isName(partsOf, locale, options, inDate)) {
          return inDate;
        }
      }
    }
    return standingName(partsOf, locale, width);
  };
}

/** The width of a month the formatter is asked to write as a name other than narrow, or `null`. */
function namedMonthWidth(
  options: Intl.DateTimeFormatOptions,
): MonthWidth | null {
  switch (options.dateStyle) {
    case "full":
    case "long":
      return "long";
    case "medium":
      return "short";
    case "short":
      return null;
    default:
      return options.month === "long" || options.month === "short"
        ? options.month
        : null;
  }
}

/** Whether the engine writes a name, which an era asks of a numeric month too. */
const writesName = (
  asked: MonthWidth | null,
  { month }: Intl.ResolvedDateTimeFormatOptions,
): boolean => asked !== null || month === "long" || month === "short";

const TIME_FIELDS = [
  "hour",
  "minute",
  "second",
  "fractionalSecondDigits",
  "dayPeriod",
  "timeZoneName",
] as const;

/**
 * Whether a single date or a range of the formatter can need a month name. A range can where the
 * single date writes none: an era adds one to a numeric month, as does the range of a month beside
 * a time, and a narrow year and month range can lose its end. A numeric month with neither an era
 * nor a time is the engine's own.
 */
function canLoseMonth(
  options: Intl.DateTimeFormatOptions,
  askedWidth: MonthWidth | null,
  resolved: Intl.ResolvedDateTimeFormatOptions,
): boolean {
  const { era, month } = options;
  return (
    writesName(askedWidth, resolved) ||
    month === "narrow" ||
    // A narrow era before year 1 is lost too, with or without a month.
    era === "narrow" ||
    (era !== undefined && (month ?? resolved.month) !== undefined) ||
    // The range of a time over two dates adds them, and with them a month.
    ((month !== undefined || era !== undefined) &&
      TIME_FIELDS.some((field) => options[field] !== undefined))
  );
}

const STYLE_FIELDS = {
  full: { weekday: "long", year: "numeric", day: "numeric" },
  long: { year: "numeric", day: "numeric" },
  medium: { year: "numeric", day: "numeric" },
  short: {},
} as const;

const TIME_STYLE = { hour: "numeric", minute: "2-digit" } as const;
const TIME_STYLE_FIELDS = {
  full: { ...TIME_STYLE, second: "2-digit", timeZoneName: "long" },
  long: { ...TIME_STYLE, second: "2-digit", timeZoneName: "short" },
  medium: { ...TIME_STYLE, second: "2-digit" },
  short: TIME_STYLE,
} as const;

/** The options of the same layout with a narrow month. */
function narrowOptions(
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormatOptions {
  const { dateStyle, timeStyle, ...rest } = options;
  if (dateStyle !== undefined) {
    return {
      ...rest,
      ...STYLE_FIELDS[dateStyle],
      ...(timeStyle && TIME_STYLE_FIELDS[timeStyle]),
      month: "narrow",
    };
  }
  return { ...options, month: "narrow" };
}

/** The type of the first part that is not a literal, walking from `from` by `step`. */
function neighbourType(
  parts: Intl.DateTimeFormatPart[],
  from: number,
  step: 1 | -1,
): Intl.DateTimeFormatPartTypes | undefined {
  for (let i = from; i >= 0 && i < parts.length; i += step) {
    if (parts[i].type !== "literal") {
      return parts[i].type;
    }
  }
  return undefined;
}

const literal = (value: string): Intl.DateTimeFormatPart[] =>
  value === "" ? [] : [{ type: "literal", value }];

/**
 * The index the month goes at when no field follows it in the narrow layout to place it by: after
 * the field before it, at the start when none precedes it, or at the end of a time-first layout.
 */
function monthIndex(
  broken: Intl.DateTimeFormatPart[],
  after: Intl.DateTimeFormatPartTypes | undefined,
): number {
  if (after !== undefined) {
    return broken.findIndex((part) => part.type === after) + 1;
  }
  const last = broken[broken.length - 1];
  const timeFirst =
    broken.length > 1 &&
    broken[0].type !== "literal" &&
    last.type === "literal" &&
    /\p{L}/u.test(last.value) &&
    !broken.some((part) => part.type === "weekday" || part.type === "era");
  return timeFirst ? broken.length : 0;
}

/** The month before the field `next` with the layout's gap between them, or `null`. */
function beforeField(
  broken: Intl.DateTimeFormatPart[],
  next: Intl.DateTimeFormatPartTypes | undefined,
  gap: string,
  month: Intl.DateTimeFormatPart,
): Intl.DateTimeFormatPart[] | null {
  const at = broken.findIndex((part) => part.type === next);
  if (at < 0) {
    return null;
  }
  const before = broken[at - 1]?.type === "literal" ? broken[at - 1] : null;
  const value = before?.value ?? "";
  return value.endsWith(gap)
    ? [
        ...broken.slice(0, before === null ? at : at - 1),
        ...literal(value.slice(0, value.length - gap.length)),
        month,
        ...literal(gap),
        ...broken.slice(at),
      ]
    : null;
}

/** The literal at `index`, or `""` when the part there is a field or there is none. */
const literalAt = (parts: Intl.DateTimeFormatPart[], index: number): string =>
  parts[index]?.type === "literal" ? parts[index].value : "";

/**
 * `broken` with `month` at `index`. The literal there is split after as many characters as `lead`,
 * the literal the layout writes before its month, holds.
 */
function monthInto(
  broken: Intl.DateTimeFormatPart[],
  index: number,
  lead: string,
  month: Intl.DateTimeFormatPart,
): Intl.DateTimeFormatPart[] {
  const joined = literalAt(broken, index);
  return [
    ...broken.slice(0, index),
    ...literal(joined.slice(0, lead.length)),
    month,
    ...literal(joined.slice(lead.length)),
    ...broken.slice(joined === "" ? index : index + 1),
  ];
}

/** The engine's parts with the month `name` put where the narrow layout `twin` has it. */
function withMonth(
  broken: Intl.DateTimeFormatPart[],
  twin: Intl.DateTimeFormatPart[],
  name: string,
): Intl.DateTimeFormatPart[] {
  const at = twin.findIndex((part) => part.type === "month");
  const month: Intl.DateTimeFormatPart = { type: "month", value: name };
  if (neighbourType(twin, at + 1, 1) === "day") {
    const placed = beforeField(broken, "day", literalAt(twin, at + 1), month);
    if (placed !== null) {
      return placed;
    }
  }
  const index = monthIndex(broken, neighbourType(twin, at - 1, -1));
  // The two separators around the empty month run together as one literal: split it.
  return monthInto(broken, index, literalAt(twin, at - 1), month);
}

/** The parts with each run of literals as one. */
function mergeLiterals(
  parts: Intl.DateTimeFormatPart[],
): Intl.DateTimeFormatPart[] {
  const out: Intl.DateTimeFormatPart[] = [];
  for (const part of parts) {
    const last = out[out.length - 1];
    if (part.type === "literal" && last?.type === "literal") {
      out[out.length - 1] = { type: "literal", value: last.value + part.value };
    } else {
      out.push(part);
    }
  }
  return out;
}

/** Whether two layouts write the same parts, one engine's kind of space or another's. */
const sameLayout = (
  one: Intl.DateTimeFormatPart[],
  other: Intl.DateTimeFormatPart[],
): boolean =>
  one.length === other.length &&
  one.every(
    (part, i) =>
      part.type === other[i].type &&
      (part.type !== "literal" ||
        part.value.replace(/\s/g, " ") === other[i].value.replace(/\s/g, " ")),
  );

/**
 * The engine's parts with the month put where `guide`, the locale's gregory layout, has it, when the
 * two are one layout with the month, and the era this calendar has no name for, taken out. `null`
 * when they differ in a field's place or a literal.
 */
function placedBy(
  broken: Intl.DateTimeFormatPart[],
  guide: Intl.DateTimeFormatPart[],
  name: string,
): Intl.DateTimeFormatPart[] | null {
  const hasEra = broken.some((part) => part.type === "era");
  const layout = mergeLiterals(
    guide.filter((part) => hasEra || part.type !== "era"),
  );
  const at = layout.findIndex((part) => part.type === "month");
  const bare = mergeLiterals(layout.filter((part) => part.type !== "month"));
  // One engine can write another kind of space in each calendar.
  if (at < 0 || !sameLayout(bare, broken)) {
    return null;
  }
  const month: Intl.DateTimeFormatPart = { type: "month", value: name };
  // The literal the month stands in splits there; a month beside a field goes between.
  const lead = literalAt(layout, at - 1);
  const before = layout.slice(0, lead === "" ? at : at - 1);
  return monthInto(broken, mergeLiterals(before).length, lead, month);
}

/** Whether two layouts write the same fields in the same order, the month and era apart. */
function sameOrder(
  broken: Intl.DateTimeFormatPart[],
  twin: Intl.DateTimeFormatPart[],
): boolean {
  const fields = (parts: Intl.DateTimeFormatPart[]): string =>
    parts
      .map((part) => part.type)
      .filter((type) => !["literal", "month", "era"].includes(type))
      .join();
  return fields(broken) === fields(twin);
}

/**
 * The parts with the narrow era `name` put where the empty one stood: before the last space of the
 * literal that leads to the year, or at the start where no year is written.
 */
function withEra(
  parts: Intl.DateTimeFormatPart[],
  name: string,
): Intl.DateTimeFormatPart[] {
  const year = parts.findIndex((part) => part.type === "year");
  const era: Intl.DateTimeFormatPart = { type: "era", value: name };
  if (parts[year - 1]?.type !== "literal") {
    return [era, ...parts];
  }
  const { value } = parts[year - 1];
  return [
    ...parts.slice(0, year - 1),
    ...literal(value.slice(0, -1)),
    era,
    ...literal(value.slice(-1)),
    ...parts.slice(year),
  ];
}

/**
 * Whether a layout writes its month inside brackets, after the date: the pattern a skeleton with no
 * layout of its own is given, which does not show where the month stands (vi `(Tháng: 12)`).
 */
const appendsMonth = (layout: Intl.DateTimeFormatPart[]): boolean =>
  layout[
    layout.findIndex((part) => part.type === "month") + 1
  ]?.value.startsWith(")") === true;

/**
 * `placed`, when it writes the month on the side of the year and the day that `twin` does, or
 * `null`. A gregory layout with the empty month and era taken out can be the engine's text while the
 * ISO 8601 one writes the month on the other side of the year (Kashmiri).
 */
function onTwinSide(
  placed: Intl.DateTimeFormatPart[] | null,
  twin: Intl.DateTimeFormatPart[],
): Intl.DateTimeFormatPart[] | null {
  const monthFirst = (
    parts: Intl.DateTimeFormatPart[],
    type: Intl.DateTimeFormatPartTypes,
  ): boolean | null => {
    const month = parts.findIndex((part) => part.type === "month");
    const other = parts.findIndex((part) => part.type === type);
    return month < 0 || other < 0 ? null : month < other;
  };
  return placed !== null &&
    (["year", "day"] as const).every(
      (type) =>
        (monthFirst(placed, type) ?? true) ===
        (monthFirst(twin, type) ?? monthFirst(placed, type) ?? true),
    )
    ? placed
    : null;
}

/**
 * The engine's parts with the month put before the field the gregory layout writes it before, or
 * `null` when that layout has its fields in another order.
 */
function byGregory(
  broken: Intl.DateTimeFormatPart[],
  gregory: Intl.DateTimeFormatPart[],
  name: string,
): Intl.DateTimeFormatPart[] | null {
  const at = gregory.findIndex((part) => part.type === "month");
  return at < 0 || !sameOrder(broken, gregory)
    ? null
    : beforeField(
        broken,
        neighbourType(gregory, at + 1, 1),
        literalAt(gregory, at + 1),
        { type: "month", value: name },
      );
}

/**
 * The engine's parts with the month `name` put inside the brackets the engine left empty
 * (`(Month: )`, the layout of a month with no place of its own), or `null`.
 */
function inBrackets(
  broken: Intl.DateTimeFormatPart[],
  name: string,
): Intl.DateTimeFormatPart[] | null {
  const index = broken.findIndex((part) => /\([^()]*: \)/.test(part.value));
  if (index < 0) {
    return null;
  }
  const { value } = broken[index];
  const split = value.search(/(?<=\([^()]*: )\)/);
  return [
    ...broken.slice(0, index),
    ...literal(value.slice(0, split)),
    { type: "month", value: name },
    ...literal(value.slice(split)),
    ...broken.slice(index + 1),
  ];
}

/**
 * The engine's parts with the month `name` put where its separator still opens the text: an empty
 * month at the start leaves it there, before the space that followed it. Two spaces at the start are
 * the two around an empty month (`  at 6 am`), which goes between them. `null` for any other text.
 */
function atStart(
  broken: Intl.DateTimeFormatPart[],
  name: string,
): Intl.DateTimeFormatPart[] | null {
  const lead = broken[0];
  if (broken.length < 2 || lead.type !== "literal") {
    return null;
  }
  const spaces = lead.value.trim() === "";
  if (!spaces && !/^\s\s/.test(lead.value)) {
    return null;
  }
  const at = spaces ? -1 : 1;
  return [
    ...literal(lead.value.slice(0, at)),
    { type: "month", value: name },
    ...literal(lead.value.slice(at)),
    ...broken.slice(1),
  ];
}

function readerFor(
  formatter: Intl.DateTimeFormat,
  width: MonthWidth,
  narrow: () => Intl.DateTimeFormat,
  gregory: () => Intl.DateTimeFormat,
  nameOf: MonthNameReader,
  eraOf: (ms: number) => string | null,
  writesMonth = true,
): IsoMonthReader {
  // A few narrow layouts leave out a month the asked width prints: brackets left empty, or else
  // the separator at the start, show its place. Where the locale's gregory layout has no month
  // either, neither does this one on a release that prints the names.
  const withoutNarrowMonth = (
    broken: Intl.DateTimeFormatPart[],
    name: string,
    ms: number,
  ): Intl.DateTimeFormatPart[] =>
    inBrackets(broken, name) ??
    (valueOf(gregory().formatToParts(ms), "month") === undefined
      ? null
      : atStart(broken, name)) ??
    broken;
  // A narrow month can change the pattern that joins the date to the time: where it moves a field,
  // the locale's gregory layout places the month, on the side of the year and day the narrow has it.
  const byTwin = (
    broken: Intl.DateTimeFormatPart[],
    twin: Intl.DateTimeFormatPart[],
    name: string,
    ms: number,
  ): Intl.DateTimeFormatPart[] =>
    inBrackets(broken, name) ??
    (sameOrder(broken, twin)
      ? null
      : onTwinSide(
          placedBy(broken, gregory().formatToParts(ms), name),
          twin,
        )) ??
    (appendsMonth(twin)
      ? (atStart(broken, name) ??
        byGregory(broken, gregory().formatToParts(ms), name))
      : null) ??
    withMonth(broken, twin, name);
  const withName = (ms: number): Intl.DateTimeFormatPart[] => {
    const broken = formatter.formatToParts(ms);
    if (!writesMonth || valueOf(broken, "month") !== undefined) {
      return broken;
    }
    const twin = narrow().formatToParts(ms);
    const alone = !broken.some(
      (part) => part.type === "year" || part.type === "day",
    );
    const name = nameOf(width, alone, ms);
    if (name === undefined) {
      return broken;
    }
    return valueOf(twin, "month") === undefined
      ? withoutNarrowMonth(broken, name, ms)
      : byTwin(broken, twin, name, ms);
  };
  const parts = (ms: number): Intl.DateTimeFormatPart[] => {
    const named = withName(ms);
    const era = eraOf(ms);
    return era === null || valueOf(named, "era") !== undefined
      ? named
      : withEra(named, era);
  };
  /** The names the engine left out, each with its place in the engine's own text. */
  const added = (ms: number): (readonly [number, string, string])[] => {
    const broken = formatter.formatToParts(ms);
    const out: (readonly [number, string, string])[] = [];
    let at = 0;
    for (const part of parts(ms)) {
      if (
        (part.type === "month" || part.type === "era") &&
        valueOf(broken, part.type) === undefined
      ) {
        out.push([at, part.value, part.type]);
      } else {
        at += part.value.length;
      }
    }
    return out;
  };
  return {
    broken: (ms) => textOf(formatter.formatToParts(ms)),
    parts,
    insertion: (ms) => {
      const month = added(ms).find((name) => name[2] === "month");
      return month === undefined ? null : [month[0], month[1]];
    },
    // Inserted into the engine's own text, which can write a space its parts do not.
    format: (ms) =>
      added(ms).reduceRight(
        (text, [at, name]) => text.slice(0, at) + name + text.slice(at),
        formatter.format(ms),
      ),
  };
}

/** A time value as `format` reads it: a number, a `Date`, or `undefined` for now. */
const msOf = (date: Date | number | undefined): number =>
  date === undefined ? Temporal.Now.instant().epochMilliseconds : Number(date);

const noRangeParts = (): never => {
  throw new TypeError("formatRangeToParts is not available");
};

/**
 * The options the range field check (`rangeFields.ts`) builds its clone with. It reads the engine's
 * own ranges, so where the month names are lost it asks for a narrow month, which the engine prints.
 * A time with no day is asked for the day too: some locales write a lone narrow month beside a time
 * as a number in a single date and as a letter in a range (ia `2, 7:05`, `f 5, 07:05`).
 */
export function fieldCheckOptions(
  options: Intl.DateTimeFormatOptions,
  calendar: string,
): Intl.DateTimeFormatOptions {
  const lost =
    calendar === "iso8601" &&
    isIsoMonthNameCompatNeeded() &&
    // The engine writes a numeric month as a name where an era is asked.
    (namedMonthWidth(options) !== null ||
      (options.era !== undefined && options.month !== undefined));
  if (!lost) {
    return options;
  }
  const narrow = narrowOptions(options);
  return narrow.hour !== undefined && narrow.day === undefined
    ? { ...narrow, day: "numeric" }
    : narrow;
}

/**
 * A stand-in for `formatter` that writes the month names, or `formatter` itself when it writes no
 * named month in the ISO 8601 calendar or the engine prints them.
 *
 * @param formatter the engine formatter
 * @param options the options it was built with
 * @param build builds an engine formatter without this repair
 *
 * @example repairIsoMonthNames(new Intl.DateTimeFormat("en-u-ca-iso8601", { dateStyle: "long", timeZone: "UTC" }), { dateStyle: "long", timeZone: "UTC" }, (l, o) => new Intl.DateTimeFormat(l, o)).format(0) // "1970 January 1"
 */
export function repairIsoMonthNames(
  formatter: Intl.DateTimeFormat,
  options: Intl.DateTimeFormatOptions,
  build: BuildFormatter,
): Intl.DateTimeFormat {
  // A runtime that prints the names reads nothing here.
  if (!isIsoMonthNameCompatNeeded()) {
    return formatter;
  }
  let resolved: Intl.ResolvedDateTimeFormatOptions;
  try {
    resolved = formatter.resolvedOptions();
  } catch {
    return formatter;
  }
  if (resolved.calendar !== "iso8601") {
    return formatter;
  }
  // Copied once, for this calendar only. The asked width, not the resolved one: a pattern whose
  // month is missing can report it as numeric.
  const asked = { ...options };
  const askedWidth = namedMonthWidth(asked);
  const writesMonth = askedWidth !== null || resolved.month !== undefined;
  if (!canLoseMonth(asked, askedWidth, resolved)) {
    return formatter;
  }
  const width = askedWidth ?? "short";
  const { locale, timeZone } = resolved;
  const narrowOf = (of: Intl.DateTimeFormatOptions) => {
    let narrow: Intl.DateTimeFormat | undefined;
    return () => (narrow ??= build(locale, narrowOptions(of)));
  };
  const gregoryOf = (of: Intl.DateTimeFormatOptions) => {
    let gregory: Intl.DateTimeFormat | undefined;
    return () =>
      (gregory ??= build(locale, { ...of, calendar: "gregory", timeZone }));
  };
  const nameOf = monthNameReader(locale, timeZone, build);
  // Before year 1 the narrow era is the locale's gregory one, and it is lost with the months.
  const eraOf = (of: Intl.DateTimeFormatOptions) => {
    const gregory = gregoryOf(of);
    return (ms: number): string | null =>
      of.era === "narrow" && localTime(ms, timeZone).year < 1
        ? (valueOf(gregory().formatToParts(ms), "era") ?? null)
        : null;
  };
  const narrow = narrowOf(asked);
  const reader = readerFor(
    formatter,
    width,
    narrow,
    gregoryOf(asked),
    nameOf,
    eraOf(asked),
    writesMonth,
  );
  const readers = new Map<string, IsoMonthReader>();
  const context: IsoMonthRangeContext = {
    formatter,
    options: asked,
    resolved,
    reader,
    named: writesName(askedWidth, resolved),
    narrow,
    readerOf: (other) => {
      // A range asks for the same few field sets every call: each one's formatters are built once.
      const key = JSON.stringify(other);
      let kept = readers.get(key);
      if (kept === undefined) {
        kept = readerFor(
          build(locale, other),
          namedMonthWidth(other) ?? width,
          narrowOf(other),
          gregoryOf(other),
          nameOf,
          eraOf(other),
        );
        readers.set(key, kept);
      }
      return kept;
    },
  };
  const standIn: Intl.DateTimeFormat = {
    format: (date?: Date | number): string => reader.format(msOf(date)),
    formatToParts: (date?: Date | number): Intl.DateTimeFormatPart[] =>
      reader.parts(msOf(date)),
    formatRange(start: Date | number, end: Date | number): string {
      const a = msOf(start);
      const b = msOf(end);
      const hooks = rangeHooks();
      return hooks === undefined
        ? formatter.formatRange(a, b)
        : (hooks.isoMonthRange(context, a, b) ?? "");
    },
    formatRangeToParts: noRangeParts,
    resolvedOptions: (): Intl.ResolvedDateTimeFormatOptions => resolved,
  };
  markRangeHandled(standIn);
  return standIn;
}
