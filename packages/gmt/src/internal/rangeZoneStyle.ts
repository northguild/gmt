import { cachedFormatter, partValue } from "./formatterCache";
import { NUMERIC_DATE, rangeFromDatedSingles } from "./rangeSingles";
import { formatRangeChecked } from "./rangeRepairs";
import { repairRangeText } from "./repairRangeText";

/*
 * The text half of defect D16 (ICU-20548): an affected engine writes a range's zone name in a
 * narrower width than the one asked for. The names are repaired in the `formatRange` string, with
 * no range parts call: a range pattern is not visible through `resolvedOptions`, so a V8 that
 * aborts on a week-of-year year field (defect D23) cannot be told which range parts call is safe.
 * The zone names come from single-date parts, which `cachedFormatter` guards.
 */

type Options = Intl.DateTimeFormatOptions;
type Names = readonly [string | undefined, string | undefined];

/** The zone name width the options ask for: `timeStyle: "full"` asks for the long name. */
export function requestedZoneStyle(
  options: Options,
): Options["timeZoneName"] | undefined {
  return (
    options.timeZoneName ?? (options.timeStyle === "full" ? "long" : undefined)
  );
}

/** `options` asking for another zone name width; a time style has `long` as its narrower one. */
function narrowed(
  options: Options,
  timeZoneName: "short" | "shortGeneric" | "shortOffset",
): Options {
  return options.timeStyle === undefined
    ? { ...options, timeZoneName }
    : { ...options, timeStyle: "long" };
}

/** Whether `name` stands in `text` as a whole name: `GMT+9` is not in `GMT+9:30`. */
function namedAt(text: string, name: string, at: number): boolean {
  const before = text.slice(0, at);
  const after = text.slice(at + name.length);
  const cutBefore = /^\p{Script=Latin}/u.test(name)
    ? /\p{Script=Latin}$/u.test(before)
    : false;
  const cutAfter =
    (/\p{Script=Latin}$/u.test(name) && /^\p{Script=Latin}/u.test(after)) ||
    (/\p{Nd}$/u.test(name) && /^(?:\p{Nd}|:|[+−-]\p{Nd})/u.test(after));
  return !cutBefore && !cutAfter;
}

/** `text` without the whole occurrences of `name`, and whether there was one. */
function without(text: string, name: string): { rest: string; found: boolean } {
  let rest = text;
  let found = false;
  let at = rest.indexOf(name);
  while (at !== -1) {
    if (namedAt(rest, name, at)) {
      rest = `${rest.slice(0, at)}\u0000${rest.slice(at + name.length)}`;
      found = true;
    }
    at = rest.indexOf(name, at + 1);
  }
  return { rest, found };
}

/** Whether `text` holds every wanted name, and none of the narrower ones beside them. */
function holdsNames(
  text: string,
  wanted: Names,
  narrower: readonly (string | undefined)[],
): boolean {
  let rest = text;
  const longestFirst = [...new Set(wanted)]
    .filter((name): name is string => name !== undefined)
    .toSorted((a, b) => b.length - a.length);
  for (const name of longestFirst) {
    const removed = without(rest, name);
    if (!removed.found) {
      return false;
    }
    rest = removed.rest;
  }
  return narrower.every(
    (name) =>
      name === undefined ||
      longestFirst.includes(name) ||
      !without(rest, name).found,
  );
}

/**
 * Whether `text` lacks a zone name of an end whose name is not the other end's. A range pattern has
 * one zone name (UTS #35 `intervalFormats`), so on the day the clocks change an engine labels both
 * times with the name of one of them.
 *
 * @example lacksZoneName("1:30 – 3:00 AM GMT", formatter, summerMs, winterMs) // true
 */
export function lacksZoneName(
  text: string,
  formatter: Intl.DateTimeFormat,
  ms1: number,
  ms2: number,
): boolean {
  const names: Names = [
    partValue(formatter, ms1, "timeZoneName"),
    partValue(formatter, ms2, "timeZoneName"),
  ];
  return names[0] !== names[1] && !holdsNames(text, names, []);
}

/** Whether a range's two halves, either side of its dash, are one text. */
function halvesEqual(text: string): boolean {
  const halves = text.split(/\s[–—-]\s/u);
  return halves.length === 2 && halves[0] === halves[1];
}

/**
 * The range in the requested zone name width. In order, the first that holds the requested names:
 * the engine's own range; the same text with its narrower names replaced; a narrower style's range
 * with its names replaced; the two single texts, joined. Two days whose single texts are equal are
 * never left as two equal ends.
 *
 * @param locale the locale or locale list
 * @param formatOptions the options of the range, zone already set
 * @param ms1 the start in epoch milliseconds
 * @param ms2 the end in epoch milliseconds
 * @returns the range, or `""` when there is none
 *
 * @example rangeWithRepairedZoneNames("en", { hour: "numeric", timeZone: "Asia/Tokyo", timeZoneName: "long" }, 0, 3_600_000) // "9 – 10 AM Japan Standard Time"
 */
export function rangeWithRepairedZoneNames(
  locale: string | string[] | undefined,
  formatOptions: Options,
  ms1: number,
  ms2: number,
): string {
  const of = (options: Options): Intl.DateTimeFormat =>
    cachedFormatter("DateTimeFormat", locale, options);
  const namesOf = (options: Options): Names => {
    const formatter = of(options);
    const nameAt = (ms: number): string | undefined =>
      partValue(formatter, ms, "timeZoneName");
    return [nameAt(ms1), nameAt(ms2)];
  };
  const want = of(formatOptions);
  const wanted = namesOf(formatOptions);
  const dates = of({
    calendar: formatOptions.calendar,
    timeZone: formatOptions.timeZone,
    ...NUMERIC_DATE,
  });
  const apart =
    dates.format(ms1) !== dates.format(ms2) &&
    want.format(ms1) === want.format(ms2);
  const tellsApart = (text: string): boolean => !(apart && halvesEqual(text));
  const engine = formatRangeChecked(want, formatOptions, ms1, ms2);
  // No single date prints a zone name (the `iso8601` patterns drop it), so none is missing.
  const nameless = wanted[0] === undefined && wanted[1] === undefined;
  const narrow = (["short", "shortGeneric", "shortOffset"] as const).map(
    (width) => narrowed(formatOptions, width),
  );
  const narrower = narrow.flatMap((options) => [...namesOf(options)]);
  const holds = (text: string): boolean =>
    holdsNames(text, wanted, narrower) && tellsApart(text);
  if (engine !== null) {
    if (nameless ? tellsApart(engine) : holds(engine)) {
      return engine;
    }
    // The engine's layout for the asked style, with only the names it cut written out.
    for (const options of narrow) {
      const out = repairRangeText(engine, namesOf(options), wanted);
      if (out !== null && holds(out)) {
        return out;
      }
    }
  }
  return (
    fromNarrowRange([narrow[0]!, narrow[2]!]) ??
    rangeFromDatedSingles(locale, formatOptions, ms1, ms2)
  );

  /** A narrower style's range with its names replaced, else `null`. */
  function fromNarrowRange(styles: readonly Options[]): string | null {
    for (const options of styles) {
      // The year repair first, then the zone names: it changes digits only.
      const text = formatRangeChecked(of(options), options, ms1, ms2);
      if (text === null) {
        continue;
      }
      // A range can write a name a single date does not: `el` writes `GMT-4` in a range and a long
      // name for some single times: with a 24-hour clock in any calendar, or outside the Gregorian
      // calendar. So the names of the Gregorian calendar are read next, then those of its 12-hour
      // clock.
      const gregory = { ...options, calendar: "gregory" };
      const carriers = [
        options,
        gregory,
        { ...gregory, hour12: undefined, hourCycle: "h12" as const },
      ];
      for (const carrier of carriers) {
        const out = repairRangeText(text, namesOf(carrier), wanted);
        if (out !== null && tellsApart(out)) {
          return out;
        }
      }
    }
    return null;
  }
}
