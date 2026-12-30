// Dates read by `parse*WithPattern` in a calendar whose dates are not Gregorian ones: the calendar
// a locale tag names with `-u-ca-`. Every name and number form is the host's.
import { calendarDateFromEra } from "./calendarDateFromEra";
import { eraNamesOf, monthNamesOfYear, namedCalendarOf } from "./calendarNames";
import { canonicalCalendarSystem } from "./calendarSystemIds";
import { cachedFormatter, cachedHostRead } from "./formatterCache";
import { nativeDigitsFor, readDigits } from "./localeDigits";
import {
  buildNameAlternation,
  matchName,
  matchingIndexes,
  namedValue,
  toMatchText,
  type TokenKind,
} from "./patternText";
import { Temporal } from "./temporal";
import { calendarDateFromMonthCode, calendarFieldsOf } from "./temporalCompat";
import type { CalendarSystem } from "../types";
import type { LocaleNameStyle } from "../plain/locale/getLocaleMonthNames";

/** A date the calendar's number forms are read from; any modern date serves. */
const MODERN_DATE = "2024-07-01";

/** A year of the 60-year cycle is 1 to 60. */
const CYCLE_YEARS = 60;

/** The first day of a Japanese era, whose year 1 hosts may write as a word (`ja` 元). */
const ERA_FIRST_YEAR_DATE = "2019-05-01";

// Free text for a month or era name, shortest first. The longest names are well under 40.
const ANY_NAME = "[\\s\\S]{1,40}?";

// Era years are written unpadded (民國113年, 令和6年), so a year has one to four digits.
const YEAR_SOURCE = "\\d\\d?\\d?\\d?";

/** How a token is read in a named calendar: as digits, or as free text checked after the match. */
export type CalendarPatternSource =
  | { digitSource: string }
  | { textSource: string };

/** A captured month or era name, and the width of the token that read it. */
interface CalendarText {
  text: string;
  width: "long" | "short";
}

/** The captures of a named calendar that `dateInCalendar` reads. */
export interface CalendarTexts {
  month?: CalendarText;
  era?: CalendarText;
}

/**
 * The calendar a locale tag's dates are read in.
 *
 * A `-u-ca-` keyword decides (ECMA-402 ResolveLocale), and a calendar with years of its own is read
 * only where the host has data for the locale. Without one the text could be in the
 * locale's default calendar or in the Gregorian one, and the default is host data, so only a
 * locale whose default is Gregorian is read.
 *
 * @param locale a resolved BCP 47 tag
 * @returns the calendar, `"gregory"` for a Gregorian reading, or null where nothing is read
 *
 * @example patternCalendarOf("en-u-ca-hebrew") // "hebrew"
 * @example patternCalendarOf("th-TH") // null
 */
export function patternCalendarOf(locale: string): CalendarSystem | null {
  // Every parse asks, so the answer is kept for each tag.
  return cachedHostRead("patternCalendar", [locale], () => {
    const named = namedCalendarOf(locale);
    if (named === undefined) return null;
    const calendar =
      named ??
      cachedFormatter("DateTimeFormat", locale, {
        timeZone: "UTC",
      }).resolvedOptions().calendar;
    if (calendar !== "gregory" && calendar !== "iso8601") return named;
    // A keyword the host dropped still says the text is not Gregorian.
    const asked = canonicalCalendarSystem(
      new Intl.Locale(locale).calendar ?? "",
    );
    return asked === null || asked === "gregory" || asked === "iso8601"
      ? "gregory"
      : null;
  });
}

// One part of an ISO date as the host writes it in a calendar, or "" when it writes none.
function partIn(
  locale: string,
  calendar: string,
  isoDate: string,
  types: readonly string[],
  options: Intl.DateTimeFormatOptions,
): string {
  return cachedHostRead(
    "datePart",
    [locale, calendar, isoDate, types, options],
    () =>
      cachedFormatter("DateTimeFormat", locale, {
        ...options,
        calendar,
        timeZone: "UTC",
      })
        .formatToParts(
          Temporal.PlainDate.from(isoDate).toZonedDateTime("UTC")
            .epochMilliseconds,
        )
        .find((part) => types.includes(part.type))?.value ?? "",
  );
}

// The word the host writes for the first year of an era, or null when it writes a digit.
function firstYearWord(locale: string, calendar: string): string | null {
  const word = partIn(locale, calendar, ERA_FIRST_YEAR_DATE, ["year"], {
    era: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const digits = nativeDigitsFor(locale);
  return /^\p{L}$/u.test(word) && !digits?.includes(word) ? word : null;
}

/** The year as digits: the host's word for an era's first year is 1. */
export function calendarYearText(
  locale: string,
  calendar: string,
  text: string,
): string {
  return text === firstYearWord(locale, calendar) ? "1" : text;
}

// Whether a form written as digits is the number of its own month (`cs` "10" beside "říj"). Any
// other number, and any number for a leap month, names nothing.
function isOwnNumber(name: string, locale: string, code: string): boolean {
  const read = readDigits(name, nativeDigitsFor(locale));
  return read !== null && Number(read.ascii) === Number(code.slice(1));
}

// The names each month of one calendar year goes by, in any of the four contexts the Gregorian
// reader uses (UTS #35 Part 4, Parsing Dates and Times). A form written as a number is a name only
// as the month's own number.
function monthNamesByCode(
  locale: string,
  calendar: string,
  year: number,
  width: CalendarText["width"],
): ReadonlyMap<string, readonly string[]> {
  const asked = hostYear(calendar, year);
  return cachedHostRead("monthForms", [locale, calendar, asked, width], () =>
    readMonthNames(locale, calendar, asked, width),
  );
}

// `monthNamesByCode`, asked of the host.
function readMonthNames(
  locale: string,
  calendar: string,
  year: number,
  width: CalendarText["width"],
): ReadonlyMap<string, readonly string[]> {
  const lists = [
    {},
    { day: "numeric" },
    { year: "numeric" },
    { day: "numeric", year: "numeric" },
  ].map((fields) =>
    monthNamesOfYear(
      locale,
      calendar,
      year,
      width,
      fields as Intl.DateTimeFormatOptions,
    ),
  );
  const codes = [...(lists[0] as ReadonlyMap<string, string>).keys()];
  return new Map(
    codes.map((code) => {
      const names = lists
        .map((list) => toMatchText(list.get(code) ?? ""))
        .filter(
          (name) =>
            name !== "" &&
            (!/^\p{Nd}+$/u.test(name) || isOwnNumber(name, locale, code)),
        );
      return [code, [...new Set(names)]];
    }),
  );
}

// The calendar year of the modern date the names are read around.
function modernYear(calendar: string): number {
  return calendarFieldsOf(Temporal.PlainDate.from(MODERN_DATE), calendar).year;
}

// Whether every month of a calendar year is an ISO month: it starts on ISO day 1 and lasts as
// long. Month codes M01 to M12 then cover the year.
function hasIsoMonths(calendar: string, year: number): boolean {
  const startOf = (y: number, month: number): Temporal.PlainDate | null =>
    calendarDateFromMonthCode(
      calendar,
      y,
      `M${String(month).padStart(2, "0")}`,
      1,
    );
  const starts = Array.from({ length: 13 }, (_, index) =>
    index < 12 ? startOf(year, index + 1) : startOf(year + 1, 1),
  );
  return starts.every((start, index) => {
    const next = starts[index + 1];
    return (
      start !== null &&
      start.day === 1 &&
      (next === undefined ||
        (next !== null &&
          Temporal.PlainDate.compare(start.add({ months: 1 }), next) === 0))
    );
  });
}

// The year whose month names and numbers stand for a year's. ISO months are one set of months, so
// a modern year answers for them in every year: a host's list can differ with the era it writes
// the year in (`eu` japanese before 1873), and the accepted names must not depend on the year read.
function hostYear(calendar: string, year: number): number {
  return cachedHostRead("hostYear", [calendar, year], () =>
    hasIsoMonths(calendar, year) ? modernYear(calendar) : year,
  );
}

// The source of a name capture. The names the calendar is known by come first, so a name holding
// the pattern's own literal (`th` จุมาดา II) is captured whole; any other text follows, for a
// name a modern year does not have, such as a Chinese leap month.
function nameSource(locale: string, names: Iterable<string>): string {
  const { spellings } = namedValue([...new Set(names)], locale);
  return `(?:${[buildNameAlternation(spellings), ANY_NAME].filter(Boolean).join("|")})`;
}

/** The regex sources of a named calendar's year, month and era tokens. */
export function calendarPatternSources(
  locale: string,
  calendar: string,
): (
  kind: TokenKind,
  regexSource: string | undefined,
) => CalendarPatternSource | undefined {
  const word = firstYearWord(locale, calendar);
  const yearFull = {
    digitSource:
      word === null ? YEAR_SOURCE : `(?:${YEAR_SOURCE}|${toMatchText(word)})`,
  };
  // Two years in a row hold a leap and a common year of the Hebrew calendar.
  const months = (width: CalendarText["width"]) => {
    const year = modernYear(calendar);
    return {
      textSource: nameSource(
        locale,
        [year, year + 1].flatMap((candidate) =>
          [
            ...monthNamesByCode(locale, calendar, candidate, width).values(),
          ].flat(),
        ),
      ),
    };
  };
  const eras = (width: CalendarText["width"]) => ({
    textSource: nameSource(
      locale,
      [...eraNamesOf(locale, calendar, width).values()].map(toMatchText),
    ),
  });
  const sources: Partial<Record<TokenKind, () => CalendarPatternSource>> = {
    yearFull: () => yearFull,
    monthNameShort: () => months("short"),
    monthNameLong: () => months("long"),
    eraShort: () => eras("short"),
    eraLong: () => eras("long"),
  };
  // A calendar year has up to thirteen months.
  return (kind, regexSource) =>
    kind === "monthNumber"
      ? { digitSource: (regexSource as string).replace("1[0-2]", "1[0-3]") }
      : sources[kind]?.();
}

/** Today's year in a calendar as dates write it: the era year, where the calendar has eras. */
export function calendarYearNow(calendar: string): number {
  const today = Temporal.Now.instant().toZonedDateTimeISO("UTC").toPlainDate();
  const { year, eraYear } = calendarFieldsOf(today, calendar);
  return eraYear ?? year;
}

// The year the host writes beside a month of one width, in ASCII digits.
function printedYear(
  locale: string,
  calendar: string,
  month: "long" | "short" | "numeric",
): string {
  // A whole date: on its own a Chinese year may be written as the cycle name alone.
  return partIn(locale, calendar, MODERN_DATE, ["year", "relatedYear"], {
    year: "numeric",
    month,
    day: "numeric",
    numberingSystem: "latn",
  });
}

// Whether a written year says which year of the calendar it is. The year a host writes beside a
// long month must be Temporal's `year` (`japanese` writes the era year). Beside a numeric or a
// short month some hosts write the position in the 60-year cycle instead (`fr` chinese), and
// there a year the cycle could hold says nothing.
function namesTemporalYear(
  locale: string,
  calendar: string,
  written: number,
): boolean {
  const { year } = calendarFieldsOf(
    Temporal.PlainDate.from(MODERN_DATE),
    calendar,
  );
  if (Number(printedYear(locale, calendar, "long")) !== year) return false;
  if (written < 1 || written > CYCLE_YEARS) return true;
  return (["numeric", "short"] as const).every((month) => {
    const printed = printedYear(locale, calendar, month);
    return !/^\d+$/.test(printed) || Number(printed) === year;
  });
}

// Whether the host writes month `Mnn` as the number nn. Three years in a row hold a leap month
// wherever a calendar numbers it as an ordinary month (Hebrew).
function writesMonthDigits(
  locale: string,
  calendar: string,
  year: number,
): boolean {
  const asked = hostYear(calendar, year);
  return cachedHostRead("monthDigits", [locale, calendar, asked], () =>
    readMonthDigits(locale, calendar, asked),
  );
}

// `writesMonthDigits`, asked of the host.
function readMonthDigits(
  locale: string,
  calendar: string,
  year: number,
): boolean {
  return [year, year + 1, year + 2].every((candidate) =>
    [
      ...monthNamesOfYear(locale, calendar, candidate, "long", {
        day: "numeric",
        month: "numeric",
        year: "numeric",
        numberingSystem: "latn",
      }),
    ].every(
      ([code, text]) =>
        code.endsWith("L") ||
        (/^\d+$/.test(text) && Number(text) === Number(code.slice(1))),
    ),
  );
}

// The month code a name stands for in one calendar year.
function monthCodeNamed(
  locale: string,
  calendar: string,
  year: number,
  { text, width }: CalendarText,
): string | null {
  const months = [...monthNamesByCode(locale, calendar, year, width)];
  const values = months.map(([, names]) => namedValue(names, locale));
  return months[matchName(text, values)]?.[0] ?? null;
}

// The codes of the eras whose name of one width is the text, in era order.
function eraCodesNamed(
  locale: string,
  calendar: string,
  text: string,
  width: LocaleNameStyle,
): string[] {
  const eras = [...eraNamesOf(locale, calendar, width)];
  return matchingIndexes(
    text,
    eras.map(([, name]) => namedValue([toMatchText(name)], locale)),
  ).map((index) => eras[index]![0]);
}

// The code of the era a name stands for. Two eras may share a name; the later one is read. A name
// of another width than the token's is read when it fits one era only (UTS #35 Part 4, Parsing
// Dates and Times: `is` writes the narrow "f.K." in a short date).
function eraCodeNamed(
  locale: string,
  calendar: string,
  { text, width }: CalendarText,
): string | null {
  const asked = eraCodesNamed(locale, calendar, text, width).at(-1);
  if (asked !== undefined) return asked;
  const others = new Set(
    (["narrow", "short", "long"] as const).flatMap((other) =>
      eraCodesNamed(locale, calendar, text, other),
    ),
  );
  return others.size === 1 ? [...others][0]! : null;
}

// The calendar year of a year read from text, or null when the text does not say which year it
// is. `year` is what was read, windowed if it had two digits; `digits` is the number written.
function temporalYearOf(
  locale: string,
  calendar: string,
  { year, digits }: { year: number; digits: number },
  era: string | null,
): number | null {
  if (era !== null) {
    const read = calendarFieldsOf(
      calendarDateFromEra(calendar, era, year, "M01", 1),
      calendar,
    );
    // An era year below 1 is read only in an era that counts that far (`buddhist` 0 BE);
    // elsewhere the date falls in another era, and the text named none that holds it.
    return year < 1 && read.eraYear !== year ? null : read.year;
  }
  return namesTemporalYear(locale, calendar, digits) ? year : null;
}

// The day of a month, named by its era year where the text named an era.
function dateOfMonth(
  calendar: string,
  year: number,
  inEra: { era: string; eraYear: number } | null,
  monthCode: string,
  day: number,
): Temporal.PlainDate | null {
  return inEra === null
    ? calendarDateFromMonthCode(calendar, year, monthCode, day)
    : calendarDateFromEra(calendar, inEra.era, inEra.eraYear, monthCode, day);
}

// The calendar year read, and the era year where the text named an era, or null when the text
// names no year of the calendar.
function yearRead(
  locale: string,
  calendar: string,
  hasYear: boolean,
  read: Parameters<typeof dateInCalendar>[3],
): { year: number; inEra: { era: string; eraYear: number } | null } | null {
  const era =
    read.era === undefined ? null : eraCodeNamed(locale, calendar, read.era);
  if (read.era !== undefined && era === null) return null;
  // A month-day has no year: its month names and its month lengths are read from the modern ones.
  if (!hasYear) return { year: modernYear(calendar), inEra: null };

  const written = read.fields.year as number;
  const year = temporalYearOf(
    locale,
    calendar,
    { year: written, digits: read.yearDigits ?? written },
    era,
  );
  if (year === null) return null;
  return { year, inEra: era === null ? null : { era, eraYear: written } };
}

// Whether the calendar's months are ISO months in the year read, or, for a month-day, in four
// years in a row, which hold a leap and a common year of a solar calendar.
function monthStaysIso(
  calendar: string,
  year: number,
  yearRead: boolean,
): boolean {
  const years = yearRead ? [year] : [year, year + 1, year + 2, year + 3];
  return years.every((candidate) => hasIsoMonths(calendar, candidate));
}

/**
 * The ISO fields of a date, year-month or month-day written in a named calendar.
 *
 * A year-month and a month-day are read only for a calendar whose months are ISO months, since an
 * ISO year-month cannot hold any other month.
 *
 * @param locale a resolved BCP 47 tag
 * @param calendar a canonical calendar id
 * @param has which of the year and the day the parser reads
 * @param read the captured numbers and names, and `yearDigits`, the year's number as written
 * @returns the ISO `year`, `month` and `day` (no `year` or no `day` as `has` says), or null
 * @throws RangeError for a date Temporal rejects, so a caller must guard the call
 *
 * @example dateInCalendar("en", "buddhist", { year: true, day: true }, { fields: { year: 2567, month: 3, day: 20 } }) // { year: 2024, month: 3, day: 20 }
 */
export function dateInCalendar(
  locale: string,
  calendar: string,
  has: { year: boolean; day: boolean },
  read: CalendarTexts & {
    fields: { year?: number; month?: number; day?: number };
    yearDigits?: number;
  },
): { year?: number; month: number; day?: number } | null {
  const { fields } = read;
  if (has.year && fields.year === undefined) return null;
  if (has.day && fields.day === undefined) return null;

  const dated = yearRead(locale, calendar, has.year, read);
  if (dated === null) return null;
  const { year } = dated;

  const monthCode = monthCodeRead(locale, calendar, year, read.month, fields);
  if (monthCode === null) return null;

  if (!(has.year && has.day) && !monthStaysIso(calendar, year, has.year)) {
    return null;
  }

  // A year-month and a month-day are built from the month's first day.
  const day = has.year && has.day ? (fields.day as number) : 1;
  const date = dateOfMonth(calendar, year, dated.inEra, monthCode, day);
  if (date === null) return null;
  if (!has.day) return { year: date.year, month: date.month };
  return has.year
    ? { year: date.year, month: date.month, day: date.day }
    : { month: date.month, day: fields.day };
}

// The month code of a month written as a name or a number.
function monthCodeRead(
  locale: string,
  calendar: string,
  year: number,
  name: CalendarText | undefined,
  { month }: { month?: number },
): string | null {
  if (name !== undefined) {
    return monthCodeNamed(locale, calendar, year, name);
  }
  // A number never names a leap month, and names nothing where months are not written so.
  if (month === undefined || !writesMonthDigits(locale, calendar, year)) {
    return null;
  }
  return `M${String(month).padStart(2, "0")}`;
}
