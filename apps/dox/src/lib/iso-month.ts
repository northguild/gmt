/**
 * The ISO month that holds a date, as a month page needs it: its title, its dates, its weeks and
 * the calls that placed it. The library names the month's length (`getDaysInMonth`), steps to
 * each day (`addDate`) and places the first on its weekday, so this holds no month length and no
 * leap rule. No DOM.
 */
import type { CalendarLib } from "./calendar-lib";
import { literal } from "./literal";
import { monthWeeks, type MonthWeeks } from "./month-weeks";
import { yearNumber } from "./year-input";

/** The locale the month's name is written in: regionless, so no region is chosen. */
const TEXT_LOCALE = "en";

/** The most lines `setup` holds: the month's length, its first day and that day's weekday. */
export const SETUP_LINES = 3;

/** The day of the month an ISO date ends in. */
export const dayOfMonth = (date: string): number => Number(date.slice(-2));

export interface IsoMonth {
  /** `February 2030`, or the ISO month where the library writes none. */
  title: string;
  /** The dates the library places, from the first, each with its day of the month. */
  dates: readonly { iso: string; solar: number }[];
  weeks: MonthWeeks;
  /** The calls that placed the month, as printed source. */
  setup: readonly string[];
}

const stepCall = (date: string, days: number, result: string): string =>
  `addDate(${literal(date)}, { days: ${days} }); // ${literal(result)}`;

function monthDates(
  calendar: CalendarLib,
  date: string,
  day: number,
  length: number,
): { iso: string; solar: number }[] {
  const dates: { iso: string; solar: number }[] = [];
  for (let solar = 1; solar <= length; solar += 1) {
    const iso =
      solar === day ? date : calendar.addDate(date, { days: solar - day });
    // A day outside the library's range has no date: the page simply holds fewer days.
    if (iso !== "") dates.push({ iso, solar });
  }
  return dates;
}

/**
 * The month holding `date`, or `null` where the text is no ISO date or the library gives no
 * length for its month. At the ends of the library's range the days it cannot place are left off.
 */
export function isoMonth(calendar: CalendarLib, date: string): IsoMonth | null {
  if (!calendar.isValidDate(date)) return null;
  const day = yearNumber(calendar.parseDayFromCalendarDate(date));
  const length = calendar.getDaysInMonth(date);
  if (!Number.isInteger(day) || typeof length !== "number") return null;
  const dates = monthDates(calendar, date, day, length);
  const first = dates[0];
  if (first === undefined) return null;
  const weekday = calendar.parseDayOfWeekFromDate(first.iso);
  if (typeof weekday !== "number") return null;

  const title =
    calendar.formatDate(first.iso, TEXT_LOCALE, {
      month: "long",
      year: "numeric",
    }) || first.iso.slice(0, first.iso.lastIndexOf("-"));
  return {
    title,
    dates,
    weeks: monthWeeks(
      dates.map((d) => d.iso),
      weekday,
    ),
    setup: [
      `getDaysInMonth(${literal(date)}); // ${length}`,
      ...(first.iso === date
        ? []
        : [stepCall(date, first.solar - day, first.iso)]),
      `parseDayOfWeekFromDate(${literal(first.iso)}); // ${weekday}`,
    ],
  };
}

/** The date `by` away from `date`, or `""` where the library places none: a month step or a key in a grid. */
export const moveDate = (
  calendar: CalendarLib,
  date: string,
  by: { days: number } | { months: number },
): string => calendar.addDate(date, by);
