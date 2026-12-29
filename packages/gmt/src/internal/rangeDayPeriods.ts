import { cachedFormatter, partValue } from "./formatterCache";
import { holdsWhole } from "./rangeFallback";
import { formatRangeChecked } from "./rangeRepairs";
import { NUMERIC_DATE, rangeFromDatedSingles } from "./rangeSingles";
import { repairRangeParts } from "./repairRangeParts";
import { repairRangeText } from "./repairRangeText";
import { isRangeDayPeriodCompatNeeded } from "./temporalCompat";
import { isRangeFieldCompatNeeded } from "./temporalCompat/capabilities";

/*
 * The flexible day period of a range: each end holds the period its own single text writes, in the
 * width asked for (ECMA-402 PartitionDateTimeRangePattern, defects D17 and D29).
 */

/** The engine's own formatters built on the `TypeError` path, by locale and options. */
const ownFormatters = new Map<string, Intl.DateTimeFormat>();
const MAX_OWN_FORMATTERS = 32;

/**
 * The engine's own formatter for these arguments, built once and kept while `Intl.DateTimeFormat`
 * is the constructor that built it.
 */
function ownFormatter(
  locale: string | string[] | undefined,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = JSON.stringify([locale, options]);
  const hit = ownFormatters.get(key);
  if (hit !== undefined && hit.constructor === Intl.DateTimeFormat) {
    return hit;
  }
  if (ownFormatters.size >= MAX_OWN_FORMATTERS) {
    ownFormatters.clear();
  }
  const built = new Intl.DateTimeFormat(locale, options);
  ownFormatters.set(key, built);
  return built;
}

/**
 * The carrier's range parts. A formatter whose years are repaired (D23 to D27) is a
 * stand-in with no range parts method (it throws a `TypeError`), so the engine's own formatter
 * gives them: these parts are only read where it prints the same dates (`isDateRepaired`). The
 * host that turns this repair on is SpiderMonkey, which has no week-year abort on range parts (D23).
 */
function rangePartsOf(
  carrier: Intl.DateTimeFormat,
  locale: string | string[] | undefined,
  formatOptions: Intl.DateTimeFormatOptions,
  shortZone: boolean,
  ms1: number,
  ms2: number,
): ReturnType<Intl.DateTimeFormat["formatRangeToParts"]> {
  try {
    return carrier.formatRangeToParts(ms1, ms2);
  } catch (error) {
    if (!(error instanceof TypeError)) {
      throw error;
    }
    return ownFormatter(
      locale,
      shortZone ? { ...formatOptions, timeZoneName: "short" } : formatOptions,
    ).formatRangeToParts(ms1, ms2);
  }
}

/**
 * The range with the parts a host gets wrong written in the requested form: the `timeZoneName`
 * width (defect D16, ICU-20548) and the flexible `dayPeriod` (defect D17). The part merge is
 * `repairRangeParts`. For D16 the carrier formatter uses a `short` zone name, which the engine
 * keeps; for D17 it is the requested formatter.
 *
 * `formatRangeToParts` is called only here, and a V8 that aborts on it (defect D23) never
 * turns the D17 gate on: only SpiderMonkey does, which has no such abort. D16 alone takes
 * `rangeWithRepairedZoneNames` and never calls a range parts method.
 *
 * @example rangeWithRepairedParts("en", { hour: "numeric", dayPeriod: "long", timeZone: "UTC" }, 0, 3_600_000, { zoneNames: false, dayPeriods: true }) // "12 – 1 in the morning"
 */
export function rangeWithRepairedParts(
  locale: string | string[] | undefined,
  formatOptions: Intl.DateTimeFormatOptions,
  ms1: number,
  ms2: number,
  repair: { zoneNames: boolean; dayPeriods: boolean },
): string {
  const want = cachedFormatter("DateTimeFormat", locale, formatOptions);
  const carrier = repair.zoneNames
    ? cachedFormatter("DateTimeFormat", locale, {
        ...formatOptions,
        timeZoneName: "short",
      })
    : want;
  const wanted = [want.formatToParts(ms1), want.formatToParts(ms2)] as const;
  return repairRangeParts(
    rangePartsOf(carrier, locale, formatOptions, repair.zoneNames, ms1, ms2),
    wanted,
    carrier === want
      ? wanted
      : ([carrier.formatToParts(ms1), carrier.formatToParts(ms2)] as const),
    [
      ...(repair.zoneNames ? ["timeZoneName"] : []),
      ...(repair.dayPeriods ? ["dayPeriod"] : []),
    ],
  );
}

/**
 * Whether a repair writes either end's date otherwise than the engine does. The engine's own range
 * parts then carry the wrong date. The date is asked for, since a range over two days prints it
 * when the options name none.
 *
 * @example isDateRepaired("en", { timeZone: "UTC" }, 0, 86_400_000) // false
 */
export function isDateRepaired(
  locale: string | string[] | undefined,
  formatOptions: Intl.DateTimeFormatOptions,
  ms1: number,
  ms2: number,
): boolean {
  const dated: Intl.DateTimeFormatOptions = {
    ...NUMERIC_DATE,
    ...formatOptions,
  };
  const repaired = cachedFormatter("DateTimeFormat", locale, dated);
  const own = ownFormatter(locale, dated);
  return [ms1, ms2].some((ms) => repaired.format(ms) !== own.format(ms));
}

/** The part types of a time of day. */
const TIME_PARTS = new Set<string>([
  "hour",
  "minute",
  "second",
  "fractionalSecond",
  "dayPeriod",
]);

/**
 * The time of day with its day period as a single date writes it, or `undefined` without a day
 * period. A day period alone also matches other words (`AM` is a Hebrew era, `م` a letter of
 * `مارس`).
 */
function timeWithDayPeriod(
  formatter: Intl.DateTimeFormat,
  ms: number,
): string | undefined {
  const parts = formatter.formatToParts(ms);
  if (!parts.some((part) => part.type === "dayPeriod")) return undefined;
  const first = parts.findIndex((part) => TIME_PARTS.has(part.type));
  const last = parts.findLastIndex((part) => TIME_PARTS.has(part.type));
  return parts
    .slice(first, last + 1)
    .map((part) => part.value)
    .join("");
}

/**
 * `text` with AM and PM written as the flexible day periods, read off the string, or `null` when it
 * cannot be or does not end up holding both times as the single dates write them.
 */
function periodsWritten(
  text: string,
  locale: string | string[] | undefined,
  formatOptions: Intl.DateTimeFormatOptions,
  ms1: number,
  ms2: number,
): string | null {
  const want = cachedFormatter("DateTimeFormat", locale, formatOptions);
  const plain = cachedFormatter("DateTimeFormat", locale, {
    ...formatOptions,
    dayPeriod: undefined,
    hour: formatOptions.hour ?? "numeric",
    hour12: true,
  });
  const wanted = [
    timeWithDayPeriod(want, ms1),
    timeWithDayPeriod(want, ms2),
  ] as const;
  const holdsBoth = (range: string): boolean =>
    wanted.every((time) => time !== undefined && holdsWhole(range, time));
  // Neither date writes a day period (a 24-hour clock), so there is none to replace; or the engine
  // wrote the flexible day periods itself.
  if (wanted.every((time) => time === undefined) || holdsBoth(text)) {
    return text;
  }
  const repaired = repairRangeText(
    text,
    [timeWithDayPeriod(plain, ms1), timeWithDayPeriod(plain, ms2)],
    wanted,
  );
  return repaired !== null && holdsBoth(repaired) ? repaired : null;
}

/**
 * The range with AM and PM written as the flexible day periods (defect D17), read off the
 * `formatRange` string, which the date repairs write in the engine's own layout. An affected engine
 * prints each end whole, so the start's time comes first. A range that does not end up holding
 * both times as the single dates write them (a period in another width, an hour padded otherwise)
 * is written from its two single dates.
 *
 * @returns the repaired range, or `""` when there is no range
 *
 * @example rangeWithRepairedDayPeriods("en", { hour: "numeric", dayPeriod: "short", timeZone: "UTC" }, 0, 3_600_000) // "12 – 1 in the morning"
 */
export function rangeWithRepairedDayPeriods(
  locale: string | string[] | undefined,
  formatOptions: Intl.DateTimeFormatOptions,
  ms1: number,
  ms2: number,
): string {
  const want = cachedFormatter("DateTimeFormat", locale, formatOptions);
  const text = formatRangeChecked(want, formatOptions, ms1, ms2);
  if (text === null) {
    return "";
  }
  return (
    periodsWritten(text, locale, formatOptions, ms1, ms2) ??
    rangeFromDatedSingles(locale, formatOptions, ms1, ms2)
  );
}

/** Scripts written with no space between words, where a word has no edge to test. */
const UNSPACED =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\p{Script=Tibetan}]/u;
const LETTER = /[\p{L}\p{M}]/u;

const plainSpaces = (text: string): string =>
  text.replace(/\p{Zs}/gu, " ").replace(/[\u061c\u200e\u200f]/g, "");

/** Whether `word` stands in `text` as a whole word. A digit beside it is not part of the word. */
function holdsPeriod(text: string, word: string): boolean {
  const spaced = (edge: string): boolean =>
    LETTER.test(edge) && !UNSPACED.test(edge);
  for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) {
    const before = text[at - 1] ?? "";
    const after = text[at + word.length] ?? "";
    if (
      !(spaced(word[0]!) && spaced(before)) &&
      !(spaced(word.at(-1)!) && spaced(after))
    ) {
      return true;
    }
  }
  return false;
}

/**
 * A range text that holds each end's flexible day period as a single date writes it: the engine's
 * text where it does, else its AM and PM rewritten (D17), else the two single dates, joined.
 *
 * @param text the range as repaired so far
 * @param locale the locale or locale list
 * @param formatOptions the options of the range, zone already set
 * @param ms1 the start in epoch milliseconds
 * @param ms2 the end in epoch milliseconds
 * @returns the range, or `""` when there is none
 *
 * @example keepingDayPeriods("6 – 9 in the morning", "en", { hour: "numeric", dayPeriod: "long", timeZone: "UTC" }, 21_600_000, 32_400_000) // "6 – 9 in the morning"
 */
export function keepingDayPeriods(
  text: string,
  locale: string | string[] | undefined,
  formatOptions: Intl.DateTimeFormatOptions,
  ms1: number,
  ms2: number,
): string {
  if (formatOptions.dayPeriod === undefined || text === "") {
    return text;
  }
  const rewrites = isRangeDayPeriodCompatNeeded();
  if (!(rewrites || isRangeFieldCompatNeeded())) {
    return text;
  }
  const want = cachedFormatter("DateTimeFormat", locale, formatOptions);
  const words = [ms1, ms2].map((ms) => partValue(want, ms, "dayPeriod"));
  const holds = (range: string): boolean =>
    words.every(
      (word) =>
        word === undefined ||
        holdsPeriod(plainSpaces(range), plainSpaces(word)),
    );
  if (holds(text)) {
    return text;
  }
  if (rewrites) {
    // The engine's own range parts keep its short layout (`6 – 9 in the morning`).
    if (!isDateRepaired(locale, formatOptions, ms1, ms2)) {
      const merged = rangeWithRepairedParts(locale, formatOptions, ms1, ms2, {
        zoneNames: false,
        dayPeriods: true,
      });
      if (formatOptions.timeZoneName === undefined && holds(merged)) {
        return merged;
      }
    }
    const written = periodsWritten(text, locale, formatOptions, ms1, ms2);
    if (written !== null && holds(written)) {
      return written;
    }
  }
  return rangeFromDatedSingles(locale, formatOptions, ms1, ms2);
}
