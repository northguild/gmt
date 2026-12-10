/**
 * Every calendar id the library's calendar functions take, the one list the calendar tools'
 * selects and chat schemas read.
 *
 * A type-only import: the module has no value import from gmt, so it stays off the polyfill.
 * The order is the Holiday Rule Builder's, with `chinese` and `dangi` at the end.
 */
import type { CalendarSystem } from "@northguild/gmt";

export const CALENDAR_SYSTEMS = [
  "islamic-umalqura",
  "islamic-civil",
  "islamic-tbla",
  "hebrew",
  "persian",
  "indian",
  "buddhist",
  "japanese",
  "roc",
  "ethiopic",
  "ethioaa",
  "coptic",
  "gregory",
  "iso8601",
  "chinese",
  "dangi",
] as const satisfies readonly CalendarSystem[];

/** The two lunisolar calendars GMT computes itself, which the lunar tools read. */
export const LUNISOLAR_CALENDARS = [
  "chinese",
  "dangi",
] as const satisfies readonly (typeof CALENDAR_SYSTEMS)[number][];
export type LunisolarCalendar = (typeof LUNISOLAR_CALENDARS)[number];

/** An id the library has and the list lacks: `astro check` fails on a new one. */
type Missing = Exclude<CalendarSystem, (typeof CALENDAR_SYSTEMS)[number]>;
type CalendarListIsComplete = [Missing] extends [never] ? true : Missing;
export const calendarListIsComplete: CalendarListIsComplete = true;
