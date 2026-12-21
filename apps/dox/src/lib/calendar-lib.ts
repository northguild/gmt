/**
 * Loads the real gmt functions the calendar tools call, at module granularity, and hands
 * them back as a `CalendarLib`.
 *
 * The calendar-date readers live in `plain/parse`, the builders and `convertDateToCalendar`
 * in `plain/convert`, `addDate` and `diffDate` in `plain/calculate`, the two validators in
 * `plain/validate` and the two formatters in `plain/format`. Each name is picked from its
 * module and nothing else is read.
 *
 * A heavy module: only a tool's mount imports it. A module that fails to load, or a name it
 * no longer exports, becomes a `WidgetLoadError` rather than a dead control.
 */
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";
import { WidgetLoadError } from "./widget-mount";

/** The library modules the calendar tools read, typed by the library itself. */
type Parse = typeof import("@northguild/gmt/plain/parse");
type Convert = typeof import("@northguild/gmt/plain/convert");
type Calculate = typeof import("@northguild/gmt/plain/calculate");
type Validate = typeof import("@northguild/gmt/plain/validate");
type Format = typeof import("@northguild/gmt/plain/format");

/** The names the calendar tools read from each module, the one list both the type and the pick use. */
const PARSE = [
  "parseYearFromCalendarDate",
  "parseMonthCodeFromCalendarDate",
  "parseDayFromCalendarDate",
  "parseEraFromCalendarDate",
  "parseEraYearFromCalendarDate",
  "parseDayOfWeekFromDate",
] as const;
const CONVERT = [
  "buildCalendarDateFromYear",
  "buildCalendarDateFromEra",
  "convertDateToCalendar",
] as const;
const CALCULATE = ["addDate", "diffDate", "getDaysInMonth"] as const;
const VALIDATE = ["isValidCalendarDate", "isValidDate"] as const;
const FORMAT = ["formatDate", "formatDateToParts"] as const;

/** The functions the calendar tools call, as the library declares them. */
export type CalendarLib = Pick<Parse, (typeof PARSE)[number]> &
  Pick<Convert, (typeof CONVERT)[number]> &
  Pick<Calculate, (typeof CALCULATE)[number]> &
  Pick<Validate, (typeof VALIDATE)[number]> &
  Pick<Format, (typeof FORMAT)[number]>;

export async function loadCalendarLib(): Promise<CalendarLib> {
  try {
    const [parse, convert, calculate, validate, format] = await Promise.all([
      GMT_MODULES["plain/parse"](),
      GMT_MODULES["plain/convert"](),
      GMT_MODULES["plain/calculate"](),
      GMT_MODULES["plain/validate"](),
      GMT_MODULES["plain/format"](),
    ]);
    return {
      ...pickTyped<Parse, (typeof PARSE)[number]>(parse, PARSE),
      ...pickTyped<Convert, (typeof CONVERT)[number]>(convert, CONVERT),
      ...pickTyped<Calculate, (typeof CALCULATE)[number]>(calculate, CALCULATE),
      ...pickTyped<Validate, (typeof VALIDATE)[number]>(validate, VALIDATE),
      ...pickTyped<Format, (typeof FORMAT)[number]>(format, FORMAT),
    };
  } catch (cause) {
    throw new WidgetLoadError(cause);
  }
}
