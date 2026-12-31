/**
 * npm packages outside /compare that work in several calendars, as surveyed on one day. The counts
 * were read once from each release and are not measured again, so the page prints their date.
 * Gregorian, ISO 8601 and the ISO week are left out, and each id, class or subpath counts once,
 * a fictional calendar too.
 */
export const CALENDAR_SURVEY_DATE = "2026-12-28";

export interface SurveyedPackage {
  name: string;
  version: string;
  /** Who makes it, where the package name alone does not say what it is. */
  maker?: string;
  /** Calendars the package lists. */
  listed: number;
  /** Of those, the ones it converts a date into and back. */
  bothWays: number;
  /** Of those, the ones it does date arithmetic in. */
  arithmetic: number;
}

export const CALENDAR_SURVEY: readonly SurveyedPackage[] = [
  {
    name: "@kbwood/world-calendars",
    version: "0.10.0",
    listed: 13,
    bothWays: 13,
    arithmetic: 13,
  },
  {
    name: "@naklitechie/calendar-library",
    version: "1.0.0",
    listed: 26,
    bothWays: 23,
    arithmetic: 0,
  },
  {
    name: "calendariale",
    version: "0.7.0",
    listed: 41,
    bothWays: 34,
    arithmetic: 0,
  },
  {
    name: "icu",
    version: "2.4.0",
    maker: "ICU4X",
    listed: 16,
    bothWays: 16,
    arithmetic: 16,
  },
  {
    name: "world-calendars",
    version: "1.0.4",
    listed: 14,
    bothWays: 14,
    arithmetic: 14,
  },
];
