/*
 * The Javanese (Sultan Agung) calendar by its fixed rule, under either of two counts (kurup). They
 * share the rule and differ by one day. The Yogyakarta and Surakarta palaces use `"asapon"`.
 *
 * | Kurup    | First day               | Weekday and pasaran | Last day                      |
 * | -------- | ----------------------- | ------------------- | ----------------------------- |
 * | "asapon" | 1867-01-01 = 1936-03-24 | Tuesday Pon         | 1986-12-29 = 2052-08-25       |
 * | "aboge"  | 1747-01-01 = 1819-10-20 | Wednesday Wage      | 284088-10-03 = +275760-09-13  |
 *
 * - Twelve months of 30 and 29 days in turn (Sura to Besar). Ehe, Dal and Jimakir, years 2, 5 and 8
 *   of the eight-year windu, are long: Besar has 30 days. A windu has 2,835 days.
 * - `"asapon"` ends on 25 August 2052: the kurup's last day, 30 Besar 1986, is dropped, so 1986 has
 *   354 days. The sources used give no rule for the kurup after it beyond its first weekday and
 *   pasaran (Monday Pahing), so GMT reads no date there.
 * - `"aboge"` continues after 1866 with no dropped day, as the communities that keep it do. Its
 *   dates before 1936 are not palace dates: the palaces' calendars then differed and were irregular.
 * - GMT applies the plain rule throughout. Proudfoot says the palaces changed some month lengths
 *   around each Dal year; the Yogyakarta palace's article states no such exception, and dates
 *   published for the Dal years of 2010, 2017 and 2025 follow the plain rule. Two dates printed in
 *   1937 and 1940 are a day behind it.
 * - Proudfoot's first day of the `"aboge"` count, 21 October 1819, is a Thursday Kliwon, not the
 *   Wednesday the count is named for, so GMT uses 20 October (Wednesday Wage).
 * - A day starts at sunset; the date is named by the ISO date whose daylight it holds.
 * - Both kurups map epoch days (`internal/epochDay.ts`) both ways with closed formulas: no table, no
 *   loop and no astronomy.
 *
 * Sources: I. Proudfoot, Australian National University (mcp.anu.edu.au/proudfoot/calendars.html);
 * the Yogyakarta palace's article on the Sultan Agung calendar (kratonjogja.id); and the theses of
 * Atina Zahiratul Fikrah and Rizki Mubarok, UIN Walisongo. Numbers compared, no code copied.
 *
 * GMT computes this calendar itself because no CLDR id exists for it (an owner-approved exception
 * to the rule that GMT does not compute dates CLDR names). A CLDR type that every engine accepts
 * would retire it.
 */
import { clampDay } from "./clampDay";
import type {
  JavaneseCalendarDate,
  JavaneseKurup,
} from "../../types/javanese-calendar-date";
import {
  epochDayOf,
  epochDayOfDate,
  isoDateString,
  MAX_EPOCH_DAY,
} from "../epochDay";
import { plainDateOf } from "../inputChecks";
import type { ComputedCalendar } from "./contract";
import { balanceFixedMonth, fixedMonthsBetween } from "./fixedMonths";
import { mod } from "./mod";
import { monthCodeKey, readMonthCode } from "./monthCode";

const floor = Math.floor;
const MONTHS_IN_YEAR = 12;
const DAYS_IN_WINDU = 2835;
/** The year both counts are measured from: 1 Sura 1867 is ISO 1936-03-24 in `"asapon"`. */
const BASE_YEAR = 1867;

/** Days from 1 Sura 1867 to 1 Sura `year`. */
const daysToYear = (year: number): number =>
  floor((DAYS_IN_WINDU * (year - BASE_YEAR) + 2) / 8);

/** Days of the year before `month`: months of 30 and 29 days in turn. */
const daysBeforeMonth = (month: number): number =>
  floor((59 * (month - 1) + 1) / 2);

/** What tells one kurup from another. */
interface KurupData {
  /** Epoch day of 1 Sura 1867. */
  start: number;
  firstYear: number;
  lastEpochDay: number;
  /** The year whose last day the kurup drops, or `null`. */
  shortYear: number | null;
}

/** A `ComputedCalendar` with every field of a Javanese date. */
export type JavaneseCalendar = ComputedCalendar & {
  /** @throws RangeError outside the kurup's `firstEpochDay` to `lastEpochDay` */
  fullFieldsAt(epochDay: number): JavaneseCalendarDate;
};

/** The calendar of one kurup; every member is O(1). */
function javaneseCalendar(data: KurupData): JavaneseCalendar {
  const { start, firstYear, lastEpochDay, shortYear } = data;
  const yearStart = (year: number): number => start + daysToYear(year);
  const firstEpochDay = yearStart(firstYear);

  // Only the dropped day's own year is short. Later years keep the rule's lengths, so arithmetic
  // that passes the end lands outside the range.
  const daysInYear = (year: number): number =>
    (year === shortYear ? lastEpochDay + 1 : yearStart(year + 1)) -
    yearStart(year);

  const daysInMonth = (year: number, month: number): number => {
    if (month === MONTHS_IN_YEAR) {
      return daysInYear(year) - daysBeforeMonth(MONTHS_IN_YEAR);
    }

    return month % 2 === 1 ? 30 : 29;
  };

  const fullFieldsAt = (epochDay: number): JavaneseCalendarDate => {
    if (!(epochDay >= firstEpochDay && epochDay <= lastEpochDay)) {
      throw new RangeError(`Outside the kurup's range: ${epochDay}`);
    }
    const year =
      BASE_YEAR + floor((8 * (epochDay - start) + 5) / DAYS_IN_WINDU);
    const r = epochDay - yearStart(year);
    const month = Math.min(floor((2 * r) / 59), MONTHS_IN_YEAR - 1) + 1;
    const length = daysInYear(year);

    return {
      year,
      month,
      monthCode: `M${String(month).padStart(2, "0")}`,
      day: r - daysBeforeMonth(month) + 1,
      dayOfYear: r + 1,
      daysInMonth: daysInMonth(year, month),
      daysInYear: length,
      monthsInYear: MONTHS_IN_YEAR,
      inLeapYear: length === 355,
      yearOfWindu: mod(year - BASE_YEAR, 8) + 1,
    };
  };

  return Object.freeze({
    firstEpochDay,
    lastEpochDay,
    // fallow-ignore-next-line code-duplication -- the same calendar members as zoroastrian.ts, over another calendar
    fullFieldsAt,
    fieldsAt(epochDay: number) {
      const { year, month, monthCode, day } = fullFieldsAt(epochDay);

      return { year, month, monthCode, day };
    },
    // Every year has `M01` to `M12`, so `overflow` never changes the answer.
    ordinalOfMonthCode(_year: number, monthCode: string) {
      // fallow-ignore-next-line code-duplication -- the same calendar bindings as the other computed calendars; only the month helpers differ
      const month = ordinalOfJavaneseMonthCode(monthCode);
      if (month === null) {
        throw new RangeError(`Invalid Javanese month code: ${monthCode}`);
      }

      return month;
    },
    monthCodeKey,
    daysInMonth,
    regulateDay: clampDay(daysInMonth),
    epochDayOf: (year: number, month: number, day: number) =>
      yearStart(year) + daysBeforeMonth(month) + day - 1,
    // fallow-ignore-next-line code-duplication -- the same two month bindings as the other fixed-month cores; only the month count differs
    balanceMonth: (year: number, month: number) =>
      balanceFixedMonth(MONTHS_IN_YEAR, year, month),
    monthsBetween: (
      year0: number,
      month0: number,
      year1: number,
      month1: number,
    ) => fixedMonthsBetween(MONTHS_IN_YEAR, year0, month0, year1, month1),
  });
}

/** Month code to ordinal, or `null` for anything but `M01` to `M12`. */
function ordinalOfJavaneseMonthCode(monthCode: unknown): number | null {
  const parts = readMonthCode(monthCode);

  return parts === null || parts.isLeap || parts.number > MONTHS_IN_YEAR
    ? null
    : parts.number;
}

/** The two calendars, in an object with no prototype. */
function javaneseKurups(): Readonly<Record<JavaneseKurup, JavaneseCalendar>> {
  const asaponStart = epochDayOf(1936, 3, 24);
  const kurups: Record<JavaneseKurup, JavaneseCalendar> = {
    asapon: javaneseCalendar({
      start: asaponStart,
      firstYear: BASE_YEAR,
      // 15 windu after 1 Sura 1867, less the day the kurup drops.
      lastEpochDay: asaponStart + daysToYear(1987) - 2,
      shortYear: 1986,
    }),
    aboge: javaneseCalendar({
      start: epochDayOf(1936, 3, 25),
      firstYear: 1747,
      lastEpochDay: MAX_EPOCH_DAY,
      shortYear: null,
    }),
  };

  return Object.freeze(Object.assign(Object.create(null), kurups));
}

/** The calendar of each kurup. */
export const JAVANESE_CALENDARS = /* @__PURE__ */ javaneseKurups();

/** The calendar of `kurup`, or `null` unless it is a primitive string naming one. */
export function javaneseCalendarOf(kurup: unknown): JavaneseCalendar | null {
  return typeof kurup === "string" && Object.hasOwn(JAVANESE_CALENDARS, kurup)
    ? JAVANESE_CALENDARS[kurup as JavaneseKurup]
    : null;
}

/**
 * Read an ISO date string (`plainDateOf`) as a Javanese date of `kurup`; `null` for anything
 * `plainDateOf` refuses or an unknown `kurup`.
 *
 * @throws RangeError for a date outside the kurup's range
 */
export function readJavaneseDate(
  value: unknown,
  kurup: unknown,
): JavaneseCalendarDate | null {
  const calendar = javaneseCalendarOf(kurup);
  const date = plainDateOf(value);

  return calendar === null || date === null
    ? null
    : calendar.fullFieldsAt(epochDayOfDate(date));
}

/**
 * The ISO date of a Javanese date given by year, month code and day of `kurup`, or `""` when `kurup`
 * names none, the year or day is not an integer, the month code is not `M01` to `M12`, the day does
 * not exist, or the date is outside the kurup's range.
 */
export function buildJavaneseDateFromYear(
  year: unknown,
  monthCode: unknown,
  day: unknown,
  kurup: unknown,
): string {
  const calendar = javaneseCalendarOf(kurup);
  const month = ordinalOfJavaneseMonthCode(monthCode);
  // fallow-ignore-next-line code-duplication -- the same build guard as zoroastrian.ts, over another calendar and argument
  if (
    calendar === null ||
    month === null ||
    !Number.isInteger(year) ||
    !Number.isInteger(day)
  ) {
    return "";
  }
  // fallow-ignore-next-line code-duplication -- the same day and range checks as the other build functions, over another calendar
  const y = year as number;
  const d = day as number;
  if (d < 1 || d > calendar.daysInMonth(y, month)) {
    return "";
  }
  const epochDay = calendar.epochDayOf(y, month, d);

  return epochDay >= calendar.firstEpochDay && epochDay <= calendar.lastEpochDay
    ? isoDateString(epochDay)
    : "";
}
