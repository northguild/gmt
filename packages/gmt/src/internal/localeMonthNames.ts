import { namedCalendarOf } from "./calendarNames";
import { monthNamesFor } from "./localeNames";
import { cachedFormatter } from "./formatterCache";
import { Temporal } from "./temporal";

/**
 * A locale's twelve month names in each form it writes them, January first.
 *
 * UTS #35 Part 4, Date Field Symbol Table, Month rows: `M` is the format context and `L`
 * the stand-alone context; "patterns that combine month with day-of month (e.g. "d MMMM")
 * may require the month to be in genitive form".
 */
export interface LocaleMonthNames {
  /** Names as written next to a day number (`ru` "марта", `de` short "März"). */
  readonly format: readonly string[];
  /** Names as written alone (`ru` "март", `de` short "Mär"). */
  readonly standAlone: readonly string[];
  /** Names as written next to a year (`el` "Ιανουάριος", `fa` "ژانویهٔ"). */
  readonly besideYear: readonly string[];
  /** Names as written in a date with a day and a year (`fa` "ژانویهٔ"). */
  readonly inFullDate: readonly string[];
}

const ALL_DIGITS = /^\p{Nd}+$/u;

// The month part of each month's 15th (`days`, in epoch milliseconds), printed beside `fields`.
function namesBeside(
  locale: string,
  calendar: "gregory" | "iso8601",
  width: "long" | "short",
  standAlone: readonly string[],
  days: readonly number[],
  fields: Intl.DateTimeFormatOptions,
): string[] {
  const formatter = cachedFormatter("DateTimeFormat", locale, {
    month: width,
    ...fields,
    calendar,
    numberingSystem: "latn",
    timeZone: "UTC",
  });
  return standAlone.map((alone, index) => {
    const text =
      formatter
        .formatToParts(days[index] as number)
        .find((part) => part.type === "month")?.value ?? "";
    return text === "" || ALL_DIGITS.test(text) ? alone : text;
  });
}

/**
 * Read a locale's month names in the format and the stand-alone context.
 *
 * - The stand-alone list is {@link getLocaleMonthNames}. The other three come from
 *   `formatToParts` on a month-and-day, a month-and-year and a full-date pattern, so the locale
 *   picks its own form in each.
 * - A locale that writes the month as a number in a pattern (pt-PT short, zh-CN, zh-TW,
 *   ja-JP) has no name there, so that month takes its stand-alone name.
 * - Returns `null` when one name, compared case-insensitively, names two different months
 *   across the four lists: UTS #35 Part 4, Parsing Dates and Times, matches stand-alone forms
 *   only "if they are unique".
 * - Each pattern formatter forces `numberingSystem: "latn"`: a `-u-nu-` locale such as `hanidec`
 *   prints a numeric month in letters (一, 二, 一〇) that `\p{Nd}` does not match, so a numeric
 *   month would be read as a name. With Latin digits it always reaches the stand-alone fallback.
 * - Never throws.
 *
 * @param locale A resolved BCP 47 tag
 * @param width `"long"` or `"short"`
 * @returns The four lists, or `null` for an unresolvable locale or an ambiguous name
 * @example localeMonthNames("ru-RU", "long") // { format: ["января", …], standAlone: ["январь", …], besideYear: […], inFullDate: […] }
 * @example localeMonthNames("not-a-locale-!!", "long") // null
 */
export function localeMonthNames(
  locale: string,
  width: "long" | "short",
): LocaleMonthNames | null {
  try {
    // A tag that names `iso8601` prints the names of that calendar's own patterns.
    const calendar =
      namedCalendarOf(locale) === "iso8601" ? "iso8601" : "gregory";
    const standAlone = monthNamesFor(locale, width, calendar);
    if (standAlone.length !== 12) return null;

    const days = standAlone.map(
      (_, index) =>
        Temporal.PlainDate.from({
          year: 2024,
          month: index + 1,
          day: 15,
        }).toZonedDateTime("UTC").epochMilliseconds,
    );
    const beside = (fields: Intl.DateTimeFormatOptions): string[] =>
      namesBeside(locale, calendar, width, standAlone, days, fields);
    const format = beside({ day: "numeric" });
    const besideYear = beside({ year: "numeric" });
    const inFullDate = beside({ day: "numeric", year: "numeric" });

    // name (lower-cased) -> the month it names; a second month is a collision.
    const owner = new Map<string, number>();
    for (const list of [format, standAlone, besideYear, inFullDate]) {
      for (const [index, name] of list.entries()) {
        const key = name.toLowerCase();
        const seen = owner.get(key);
        if (seen !== undefined && seen !== index) return null;
        owner.set(key, index);
      }
    }
    return { format, standAlone, besideYear, inFullDate };
  } catch {
    return null;
  }
}
