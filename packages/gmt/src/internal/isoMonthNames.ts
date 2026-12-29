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
  /** `narrow` with the year a range can add, or `null` when the options already give one. */
  readonly datedNarrow: () => Intl.DateTimeFormat | null;
  /** A reader of the same locale with other options. */
  readonly readerOf: (options: Intl.DateTimeFormatOptions) => IsoMonthReader;
  /** The month name of an instant, long or short, inside a date or standing alone. */
  readonly nameOf: (
    width: MonthWidth,
    alone: boolean,
    ms: number,
  ) => string | undefined;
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
  alone: boolean,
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
  if (alone) {
    const dated = read(locale, datedOptions(width));
    if (
      dated !== undefined &&
      !ASCII_DIGITS.test(dated) &&
      DIGITS.test(dated)
    ) {
      return dated;
    }
  }
  // The locale writes a number: its language's standard name (`1月`).
  const { language, script } = new Intl.Locale(locale).maximize();
  const named = read(`${language}-${script}`, { month: width });
  return named === undefined || ASCII_DIGITS.test(named)
    ? textOf(alonePattern)
    : named;
}

/** A month name as the locale's gregory calendar writes it, inside a date or standing alone. */
function monthNameReader(
  locale: string,
  timeZone: string,
  build: BuildFormatter,
): IsoMonthRangeContext["nameOf"] {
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
    return standingName(partsOf, locale, width, alone);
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
    (era !== undefined && (month ?? resolved.month) !== undefined) ||
    (month !== undefined &&
      TIME_FIELDS.some((field) => options[field] !== undefined))
  );
}

const STYLE_FIELDS = {
  full: { weekday: "long", year: "numeric", day: "numeric" },
  long: { year: "numeric", day: "numeric" },
  medium: { year: "numeric", day: "numeric" },
  short: {},
} as const;

/** The options of the same layout with a narrow month. */
function narrowOptions(
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormatOptions {
  const { dateStyle, calendar, numberingSystem, timeZone } = options;
  if (dateStyle !== undefined) {
    return {
      ...STYLE_FIELDS[dateStyle],
      month: "narrow",
      calendar,
      numberingSystem,
      timeZone,
    };
  }
  const narrow: Intl.DateTimeFormatOptions = { ...options, month: "narrow" };
  // A weekday beside a month alone has no narrow layout of its own.
  if (options.day === undefined && options.year === undefined) {
    delete narrow.weekday;
  }
  return narrow;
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

/** The month before the day with the narrow layout's gap between them, or `null`. */
function beforeDay(
  broken: Intl.DateTimeFormatPart[],
  gap: string,
  month: Intl.DateTimeFormatPart,
): Intl.DateTimeFormatPart[] | null {
  const day = broken.findIndex((part) => part.type === "day");
  if (day < 0) {
    return null;
  }
  const before = broken[day - 1]?.type === "literal" ? broken[day - 1] : null;
  const value = before?.value ?? "";
  return value.endsWith(gap)
    ? [
        ...broken.slice(0, before === null ? day : day - 1),
        ...literal(value.slice(0, value.length - gap.length)),
        month,
        ...literal(gap),
        ...broken.slice(day),
      ]
    : null;
}

/** The engine's parts with the month `name` put where the narrow layout `twin` has it. */
function withMonth(
  broken: Intl.DateTimeFormatPart[],
  twin: Intl.DateTimeFormatPart[],
  name: string,
): Intl.DateTimeFormatPart[] {
  const at = twin.findIndex((part) => part.type === "month");
  const lead = twin[at - 1]?.type === "literal" ? twin[at - 1].value : "";
  const month: Intl.DateTimeFormatPart = { type: "month", value: name };
  if (neighbourType(twin, at + 1, 1) === "day") {
    const gap = twin[at + 1].type === "literal" ? twin[at + 1].value : "";
    const placed = beforeDay(broken, gap, month);
    if (placed !== null) {
      return placed;
    }
  }
  const index = monthIndex(broken, neighbourType(twin, at - 1, -1));
  // The two separators around the empty month run together as one literal: split it.
  const joined = broken[index]?.type === "literal" ? broken[index].value : null;
  return [
    ...broken.slice(0, index),
    ...literal((joined ?? "").slice(0, lead.length)),
    month,
    ...literal((joined ?? "").slice(lead.length)),
    ...broken.slice(joined === null ? index : index + 1),
  ];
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

/**
 * The engine's parts with the month put where `guide` has it, when `guide` is the same layout: the
 * engine's own with its month, and its era where this calendar has no name for one, taken out.
 * `null` when the two differ in a field's place or a literal.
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
  const same =
    bare.length === broken.length &&
    bare.every(
      (part, i) =>
        part.type === broken[i].type &&
        (part.type !== "literal" ||
          part.value.replace(/\s/g, " ") ===
            broken[i].value.replace(/\s/g, " ")),
    );
  if (at < 0 || !same) {
    return null;
  }
  const month: Intl.DateTimeFormatPart = { type: "month", value: name };
  // The literal the month stands in splits there; a month beside a field goes between.
  const lead = layout[at - 1]?.type === "literal" ? layout[at - 1].value : "";
  const before = layout.slice(0, lead === "" ? at : at - 1);
  const index = mergeLiterals(before).length;
  const joined = broken[index]?.type === "literal" ? broken[index].value : "";
  return [
    ...broken.slice(0, index),
    ...literal(joined.slice(0, lead.length)),
    month,
    ...literal(joined.slice(lead.length)),
    ...broken.slice(joined === "" ? index : index + 1),
  ];
}

/**
 * The engine's parts with the month `name` put inside the brackets `twin` writes around its month,
 * where the engine's own text has them empty (Kashmiri's era beside a month), or `null`.
 */
function inBrackets(
  broken: Intl.DateTimeFormatPart[],
  twin: Intl.DateTimeFormatPart[],
  name: string,
): Intl.DateTimeFormatPart[] | null {
  const at = twin.findIndex((part) => part.type === "month");
  const lead = twin[at - 1]?.type === "literal" ? twin[at - 1].value : "";
  const open = lead.includes("(") ? lead.slice(lead.lastIndexOf("(")) : "";
  if (open === "" || !twin[at + 1]?.value.startsWith(")")) {
    return null;
  }
  const index = broken.findIndex((part) => part.value.includes(`${open})`));
  if (index < 0) {
    return null;
  }
  const { value } = broken[index];
  const split = value.indexOf(`${open})`) + open.length;
  return [
    ...broken.slice(0, index),
    ...literal(value.slice(0, split)),
    { type: "month", value: name },
    ...literal(value.slice(split)),
    ...broken.slice(index + 1),
  ];
}

function readerFor(
  formatter: Intl.DateTimeFormat,
  width: MonthWidth,
  narrow: () => Intl.DateTimeFormat,
  gregory: () => Intl.DateTimeFormat,
  nameOf: IsoMonthRangeContext["nameOf"],
  writesMonth = true,
): IsoMonthReader {
  const parts = (ms: number): Intl.DateTimeFormatPart[] => {
    const broken = formatter.formatToParts(ms);
    if (!writesMonth || valueOf(broken, "month") !== undefined) {
      return broken;
    }
    const twin = narrow().formatToParts(ms);
    const alone = !broken.some(
      (part) => part.type === "year" || part.type === "day",
    );
    const name =
      valueOf(twin, "month") === undefined
        ? undefined
        : nameOf(width, alone, ms);
    if (name === undefined) {
      return broken;
    }
    // A narrow month can change the pattern that joins the date to the time: the locale's gregory
    // layout is asked next, and the narrow layout's neighbouring fields last.
    return (
      inBrackets(broken, twin, name) ??
      placedBy(broken, twin, name) ??
      placedBy(broken, gregory().formatToParts(ms), name) ??
      withMonth(broken, twin, name)
    );
  };
  const insertion = (ms: number): readonly [number, string] | null => {
    const broken = formatter.formatToParts(ms);
    if (!writesMonth || valueOf(broken, "month") !== undefined) {
      return null;
    }
    const repaired = parts(ms);
    const at = repaired.findIndex((part) => part.type === "month");
    return at < 0
      ? null
      : [textOf(repaired.slice(0, at)).length, repaired[at].value];
  };
  return {
    broken: (ms) => textOf(formatter.formatToParts(ms)),
    parts,
    insertion,
    // Inserted into the engine's own text, which can write a space its parts do not.
    format: (ms) => {
      const text = formatter.format(ms);
      const found = insertion(ms);
      return found === null
        ? text
        : text.slice(0, found[0]) + found[1] + text.slice(found[0]);
    },
  };
}

/** A time value as `format` reads it: a number, a `Date`, or `undefined` for now. */
const msOf = (date: Date | number | undefined): number =>
  date === undefined ? Temporal.Now.instant().epochMilliseconds : Number(date);

const noRangeParts = (): never => {
  throw new TypeError("formatRangeToParts is not available");
};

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
  const narrow = narrowOf(asked);
  const reader = readerFor(
    formatter,
    width,
    narrow,
    gregoryOf(asked),
    nameOf,
    writesMonth,
  );
  const readers = new Map<string, IsoMonthReader>();
  const datedNarrow =
    asked.dateStyle === undefined && asked.year === undefined
      ? narrowOf({ ...asked, year: "numeric" })
      : () => null;
  const context: IsoMonthRangeContext = {
    formatter,
    options: asked,
    resolved,
    reader,
    named: writesName(askedWidth, resolved),
    narrow,
    datedNarrow,
    nameOf,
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
