/**
 * The facts of the Thai, Lao and Khmer lunar calendars the tools share: the ranges the library
 * reads. No value import from the library, so a server template can read them before it loads.
 * Each range has the shape of `BURMESE_RANGE`; its years are lunar years.
 */

export const KHMER_LUNAR_RANGE = {
  first: "1912-12-10",
  last: "+275760-09-13",
  /** The first lunar year whose first day is in range. */
  firstWholeYear: 2457,
  /** The last lunar year read to its last day. */
  lastWholeYear: 276291,
  /** The days of the longest month. */
  longestMonth: 30,
} as const;

export const LAO_LUNAR_RANGE = {
  first: "1954-11-26",
  last: "+275760-09-13",
  firstWholeYear: 2498,
  lastWholeYear: 276290,
  longestMonth: 30,
} as const;

export const THAI_LUNAR_RANGE = {
  first: "1991-12-07",
  last: "+275760-09-13",
  firstWholeYear: 2535,
  lastWholeYear: 276290,
  longestMonth: 30,
} as const;

/** The line a tool shows beside a holy day it works out. */
export const HOLY_DAY_NOTE =
  "Each country announces its own holy days. This is not an official calendar.";

/** The library calls a tool that reads the three lunar calendars by month names to an agent. */
export const LUNAR_CALENDAR_CALLS: readonly string[] = [
  "convertDateToKhmerLunarCalendar",
  "buildDateFromKhmerLunarCalendarYear",
  "convertDateToLaoLunarCalendar",
  "buildDateFromLaoLunarCalendarYear",
  "convertDateToThaiLunarCalendar",
  "buildDateFromThaiLunarCalendarYear",
  "formatDate",
];
