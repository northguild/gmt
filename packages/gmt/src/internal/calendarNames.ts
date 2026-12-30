// The month and era names of a calendar a locale tag names with `-u-ca-` (ECMA-402
// CreateDateTimeFormat). Every name is the host's: GMT keeps no name list and no era list.
import { canonicalCalendarSystem } from "./calendarSystemIds";
import { cachedFormatter, cachedHostRead } from "./formatterCache";
import { eraNamesFor, listFor, monthNamesFor, widthOf } from "./localeNames";
import { normalizeDateTime } from "./normalizeDateTime";
import { Temporal } from "./temporal";
import {
  calendarDateAdd,
  calendarDateFromMonthCode,
  calendarFieldsOf,
} from "./temporalCompat";
import type { CalendarSystem } from "../types";
import type { LocaleNameStyle } from "../plain/locale/getLocaleMonthNames";

/** The most months a calendar year has (Coptic, Ethiopic, or a year with a leap month). */
const MAX_MONTHS = 13;

/** More eras than any calendar has (Japanese has 7). */
const MAX_ERAS = 12;

/** A date the month names are read around; any modern date serves. */
const MODERN_DATE = "2024-07-01";

/** What hosts read from a `ca` key with no value (UTS #35 "true"; WebKit "yes"). */
const NO_VALUE: ReadonlySet<string> = new Set(["", "true", "yes"]);

/** A date in the newest era of every calendar, where the walk back through the eras starts. */
const FAR_DATE = "9999-12-31";

// The `part` of an ISO date, spelled as `formatDate` prints it; `""` when there is none.
function partOf(
  formatter: Intl.DateTimeFormat,
  date: Temporal.PlainDate,
  part: "month" | "era",
): string {
  return normalizeDateTime(
    formatter
      .formatToParts(date.toZonedDateTime("UTC").epochMilliseconds)
      .find((candidate) => candidate.type === part)?.value ?? "",
  );
}

/**
 * The calendar a tag names with `-u-ca-` (UTS #35 `ca` key), as a canonical id.
 *
 * @param resolvedLocale a well-formed BCP 47 tag
 * @returns the calendar; `null` when the tag names none (no `ca` key, or one with no value) or the
 *   host has no data for the locale, as ECMA-402 ResolveLocale then drops its keywords; `undefined`
 *   when it names a calendar GMT does not support or the host does not read
 *
 * @example namedCalendarOf("en-u-ca-islamicc") // "islamic-civil"
 * @example namedCalendarOf("th-TH") // null
 * @example namedCalendarOf("en-u-ca-islamic") // undefined
 */
export function namedCalendarOf(
  resolvedLocale: string,
): CalendarSystem | null | undefined {
  const { calendar } = new Intl.Locale(resolvedLocale);
  if (calendar === undefined || NO_VALUE.has(calendar)) return null;
  const canonical = canonicalCalendarSystem(calendar);
  if (canonical === null) return undefined;

  const read = cachedFormatter("DateTimeFormat", resolvedLocale, {
    timeZone: "UTC",
  }).resolvedOptions().calendar;
  if (canonicalCalendarSystem(read) === canonical) return canonical;
  return Intl.DateTimeFormat.supportedLocalesOf(resolvedLocale).length === 0
    ? null
    : undefined;
}

/**
 * The month names of one calendar year, as the host prints them.
 *
 * @param locale a resolved BCP 47 tag
 * @param calendar a canonical calendar id
 * @param year the calendar year
 * @param width the month width
 * @param fields the other fields of the pattern the name is read from; none reads the name alone
 * @returns month code to name, in the year's month order; a leap month has its own code
 * @throws RangeError for a year at or past Temporal's limits, so a caller must guard the call
 *
 * @example monthNamesOfYear("en", "hebrew", 5784, "long").get("M05L") // "Adar I"
 * @example monthNamesOfYear("ru", "hebrew", 5785, "long", { day: "numeric" }) // names beside a day
 */
export function monthNamesOfYear(
  locale: string,
  calendar: string,
  year: number,
  width: LocaleNameStyle,
  fields: Intl.DateTimeFormatOptions = {},
): ReadonlyMap<string, string> {
  const formatter = cachedFormatter("DateTimeFormat", locale, {
    month: width,
    ...fields,
    calendar,
    timeZone: "UTC",
  });
  const names = new Map<string, string>();
  let start = calendarDateFromMonthCode(calendar, year, "M01", 1);

  for (let month = 0; month < MAX_MONTHS && start !== null; month++) {
    const read = calendarFieldsOf(start, calendar);
    if (read.year !== year) break;
    // Mid-month keeps clear of disputes about where a month starts; M13 has only 5 or 6 days.
    const sample = start.add({ days: read.monthCode === "M13" ? 2 : 14 });
    // A month that stands alone is the whole text: `ja` writes its `月` in a literal part.
    names.set(
      read.monthCode,
      Object.keys(fields).length === 0
        ? formatter.format(sample.toZonedDateTime("UTC").epochMilliseconds)
        : partOf(formatter, sample, "month"),
    );
    start = calendarDateAdd(
      start.withCalendar(calendar),
      { months: 1 },
      "constrain",
    ).withCalendar("iso8601");
  }

  return names;
}

// Day 1 of a calendar year, as an ISO date.
function newYearOf(calendar: string, year: number): Temporal.PlainDate {
  const date = calendarDateFromMonthCode(calendar, year, "M01", 1);
  if (date === null) {
    throw new RangeError(`no first day of ${calendar} year ${year}`);
  }
  return date;
}

/**
 * The era names of a calendar, as `formatDate` prints them. The eras are found by walking back from
 * a far date, so an era Temporal adds appears by itself.
 *
 * An era with no printed name is left out, as the era before the Hijra is on some hosts.
 *
 * @param locale a resolved BCP 47 tag
 * @param calendar a canonical calendar id
 * @param width the era width
 * @returns era code to name, oldest first; empty for a calendar with no eras
 *
 * @example eraNamesOf("en", "roc", "long") // Map { "broc" => "B.R.O.C.", "roc" => "Minguo" }
 * @example eraNamesOf("en", "chinese", "long") // Map {}
 */
export function eraNamesOf(
  locale: string,
  calendar: string,
  width: LocaleNameStyle,
): ReadonlyMap<string, string> {
  // A copy, so no caller can change what is kept.
  return new Map(
    cachedHostRead("eraNames", [locale, calendar, width], () =>
      readEraNames(locale, calendar, width),
    ),
  );
}

// `eraNamesOf`, asked of the host.
function readEraNames(
  locale: string,
  calendar: string,
  width: LocaleNameStyle,
): ReadonlyMap<string, string> {
  // The formatter `formatDate` uses, so a listed era is always the era it prints.
  const formatter = cachedFormatter("DateTimeFormat", locale, {
    calendar,
    era: width,
    timeZone: "UTC",
  });
  // Era code to printed name, newest era first.
  const printed = new Map<string, string>();
  let last = Temporal.PlainDate.from(FAR_DATE);

  for (let index = 0; index < MAX_ERAS; index++) {
    const { year, era, eraYear } = calendarFieldsOf(last, calendar);
    if (era === undefined || eraYear === undefined || printed.has(era)) break;
    printed.set(era, partOf(formatter, last, "era"));
    // An era that counts backwards has eraYear = 1 - year (Intl Era and Month Code proposal).
    if (year + eraYear === 1) break;
    // The day before the era's calendar year 1 is in the era before.
    last = newYearOf(calendar, year - eraYear + 1).add({ days: -1 });
  }

  return new Map([...printed].reverse().filter(([, name]) => name !== ""));
}

// Whether the Gregorian lists answer for a calendar: none named, or one with Gregorian months.
function isGregorianNamed(
  calendar: CalendarSystem | null,
): calendar is "gregory" | "iso8601" | null {
  return calendar === null || calendar === "gregory" || calendar === "iso8601";
}

// The names of one locale; see `getLocaleMonthNames`.
export function calendarMonthNamesFor(
  locale: string | string[],
  style: LocaleNameStyle,
): string[] {
  return listFor(locale, (resolvedLocale) => {
    const calendar = namedCalendarOf(resolvedLocale);
    if (calendar === undefined) return [];
    if (isGregorianNamed(calendar)) {
      return monthNamesFor(resolvedLocale, style, calendar ?? "gregory");
    }

    const width = widthOf(style);
    const modern = calendarFieldsOf(
      Temporal.PlainDate.from(MODERN_DATE),
      calendar,
    ).year;
    // A year without a leap month: at most one of any two years in a row has one.
    for (let year = modern; year < modern + 3; year++) {
      const names = monthNamesOfYear(resolvedLocale, calendar, year, width);
      if (![...names.keys()].some((code) => code.endsWith("L"))) {
        return [...names.values()];
      }
    }
    return [];
  });
}

// The names of one locale; see `getLocaleEraNames`.
export function calendarEraNamesFor(
  locale: string | string[],
  style: LocaleNameStyle,
): string[] {
  return listFor(locale, (resolvedLocale) => {
    const calendar = namedCalendarOf(resolvedLocale);
    if (calendar === undefined) return [];
    // `iso8601` has Gregorian months but no eras, so it takes the walk below, which finds none.
    if (calendar === null || calendar === "gregory") {
      return eraNamesFor(resolvedLocale, style);
    }
    return [...eraNamesOf(resolvedLocale, calendar, widthOf(style)).values()];
  });
}
