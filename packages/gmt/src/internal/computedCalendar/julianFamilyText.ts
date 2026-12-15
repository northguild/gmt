import { epochDayOf, epochDayOfDate } from "../epochDay";
import { cachedFormatter, checkFormatterArguments } from "../formatterCache";
import { plainDateOf } from "../inputChecks";
import { normalizeDateTime } from "../normalizeDateTime";
import { plainDateFormatOptions } from "../plainFormatOptions";
import { readDateTimeFormatOptions } from "../readDateTimeFormatOptions";
import type { JulianFamilyCalendar } from "./julianFamily";

const MS_PER_DAY = 86_400_000;
/** ECMA-262 §21.4.1.1: a time value is within 8.64e15 ms, 100,000,000 days, of 1970-01-01. */
const DATE_RANGE_DAYS = 100_000_000;
/** 400 Gregorian years keep every month length and weekday. */
const GREGORIAN_CYCLE_YEARS = 400;
const DAYS_IN_WEEK = 7;
/** Day 28 exists in every Gregorian month, so it stands for the structure. */
const STRUCTURE_DAY = 28;

/** Options a Julian-family date takes no value for: the type leaves each out. */
const REFUSED_OPTIONS = [
  "calendar",
  "timeZone",
  "timeStyle",
  "dayPeriod",
  "hour",
  "minute",
  "second",
  "fractionalSecondDigits",
] as const;

type Part = Intl.DateTimeFormatPart;

/** A Gregorian date's epoch milliseconds, moved 400 years nearer if `Date` cannot hold it. */
function twinMilliseconds(year: number, month: number, day: number) {
  let y = year;
  let epochDay = epochDayOf(y, month, day);
  if (epochDay > DATE_RANGE_DAYS) {
    y -= GREGORIAN_CYCLE_YEARS;
  } else if (epochDay < -DATE_RANGE_DAYS) {
    y += GREGORIAN_CYCLE_YEARS;
  }
  const shifted = y !== year;
  if (shifted) {
    epochDay = epochDayOf(y, month, day);
  }

  return { milliseconds: epochDay * MS_PER_DAY, shifted };
}

/** The first part of `type` in `parts`, if the pattern prints one. */
function partOf(parts: readonly Part[], type: Part["type"]): Part | undefined {
  return parts.find((part) => part.type === type);
}

/** Read the caller's options once and force the Gregorian names; `null` for an option refused. */
function formatterOptionsOf(
  options: unknown,
  locale: string | string[] | undefined,
): Intl.DateTimeFormatOptions | null {
  const read = readDateTimeFormatOptions(options);
  const asked = read as Record<string, unknown>;
  if (REFUSED_OPTIONS.some((name) => asked[name] !== undefined)) {
    return null;
  }

  const gregory = { ...read, calendar: "gregory" };
  // The caller's own options raise the TypeError or RangeError Intl raises for invalid ones.
  checkFormatterArguments("DateTimeFormat", locale, gregory);

  return plainDateFormatOptions(gregory);
}

/**
 * The words of a Julian-family date, from the host's own `gregory` names.
 *
 * The Julian-family calendars share the Gregorian calendar's twelve month names and eras, so each
 * part of the text is taken from a real Gregorian date that has that part: the structure twin
 * `(year, month, min(day, 28))` gives the order, literals, month, year and era; the day twin
 * `(year, 1, day)` gives the day; the real ISO date gives the weekday. Each twin is formatted from
 * epoch milliseconds in UTC, the path `formatDate` uses, which ECMA-402 §11.5.11 `ToLocalTime`
 * computes on the proleptic Gregorian calendar.
 *
 * - A twin `Date` cannot hold (a Revised Julian date in its first or last year) is taken 400
 *   years nearer, and its year and era come from the year twin `(year, 7, 1)`.
 * - The real date `-271821-04-19` lies before the `Date` range and its weekday is read 7 days
 *   later.
 * - `options` are read as `formatDate` reads them; a `calendar`, `timeZone`, `timeStyle` or time
 *   field gives `""`. At most four `formatToParts` calls, O(1).
 *
 * @param calendar the Julian-family calendar the date is read in
 * @param value ISO PlainDate string
 * @param locale optional BCP 47 locale identifier or preference list
 * @param options optional date options; see `JulianCalendarFormatOptions`
 * @returns the localized text, or `""` for invalid input or a host that cannot write the twin
 *
 * @example formatJulianFamilyDate(JULIAN_CALENDAR, "2024-01-07", "en-US", { dateStyle: "long" }) // "December 25, 2023"
 * @example formatJulianFamilyDate(JULIAN_CALENDAR, "1900-03-13", "de-DE", { dateStyle: "long" }) // "29. Februar 1900"
 * @example formatJulianFamilyDate(JULIAN_CALENDAR, "2024-02-30", "en-US", {}) // ""
 */
export function formatJulianFamilyDate(
  calendar: JulianFamilyCalendar,
  value: unknown,
  locale?: string | string[],
  options?: unknown,
): string {
  const date = plainDateOf(value);
  if (date === null) {
    return "";
  }
  try {
    const resolved = formatterOptionsOf(options, locale);
    if (resolved === null) {
      return "";
    }
    const formatter = cachedFormatter("DateTimeFormat", locale, resolved);
    const isoEpochDay = epochDayOfDate(date);
    const f = calendar.fullFieldsAt(isoEpochDay);

    const structure = twinMilliseconds(
      f.year,
      f.month,
      Math.min(f.day, STRUCTURE_DAY),
    );
    const parts = formatter.formatToParts(structure.milliseconds);
    const replacements = new Map<Part["type"], string>();

    if (f.day > STRUCTURE_DAY) {
      const dayTwin = twinMilliseconds(f.year, 1, f.day);
      const day = partOf(formatter.formatToParts(dayTwin.milliseconds), "day");
      if (day !== undefined) {
        replacements.set("day", day.value);
      }
    }
    if (partOf(parts, "weekday") !== undefined) {
      const real =
        isoEpochDay < -DATE_RANGE_DAYS
          ? isoEpochDay + DAYS_IN_WEEK
          : isoEpochDay;
      const weekday = partOf(
        formatter.formatToParts(real * MS_PER_DAY),
        "weekday",
      );
      if (weekday !== undefined) {
        replacements.set("weekday", weekday.value);
      }
    }
    if (structure.shifted) {
      const yearTwin = formatter.formatToParts(
        twinMilliseconds(f.year, 7, 1).milliseconds,
      );
      for (const type of ["year", "era"] as const) {
        const part = partOf(yearTwin, type);
        if (part !== undefined) {
          replacements.set(type, part.value);
        }
      }
    }

    return normalizeDateTime(
      parts.map((part) => replacements.get(part.type) ?? part.value).join(""),
    );
  } catch {
    return "";
  }
}
