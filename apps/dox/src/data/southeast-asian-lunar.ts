/**
 * The facts of the Thai, Lao and Khmer lunar calendars the tools share: the holy-day note
 * and the calls. No value import from the library, so a server template can read them before it loads.
 */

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
