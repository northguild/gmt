/**
 * The library a crescent tool calls: the five functions of the Islamic crescent calendar, the
 * plain date functions the tools step, measure and name months with, and the one that builds a date of another
 * calendar. Shared by every crescent tool, so the modules are loaded and their names checked in
 * one place. A module that fails to load, or a name it no longer exports, becomes a
 * `WidgetLoadError` rather than a dead control.
 */
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";
import { WidgetLoadError } from "./widget-mount";

type CrescentModule =
  typeof import("@northguild/gmt/calendrical/islamic-crescent");
type PlainCalculate = typeof import("@northguild/gmt/plain/calculate");
type PlainValidate = typeof import("@northguild/gmt/plain/validate");
type PlainConvert = typeof import("@northguild/gmt/plain/convert");
type PlainFormat = typeof import("@northguild/gmt/plain/format");

const CRESCENT_NAMES = [
  "convertDateToIslamicCrescentCalendar",
  "buildDateFromIslamicCrescentCalendarYear",
  "addDateInIslamicCrescentCalendar",
  "subtractDateInIslamicCrescentCalendar",
  "diffDateAsDurationInIslamicCrescentCalendar",
] as const;
type CrescentName = (typeof CRESCENT_NAMES)[number];

const CALCULATE_NAMES = [
  "addDate",
  "subtractDate",
  "diffDate",
  "startOfDate",
] as const;

export interface CrescentLib {
  crescent: Pick<CrescentModule, CrescentName>;
  plain: Pick<PlainCalculate, (typeof CALCULATE_NAMES)[number]> &
    Pick<PlainValidate, "isValidDate"> &
    Pick<PlainFormat, "formatDate">;
  buildCalendarDateFromYear: PlainConvert["buildCalendarDateFromYear"];
}

export async function loadCrescentLib(): Promise<CrescentLib> {
  try {
    const [crescent, calculate, validate, convert, format] = await Promise.all([
      GMT_MODULES["calendrical/islamic-crescent"](),
      GMT_MODULES["plain/calculate"](),
      GMT_MODULES["plain/validate"](),
      GMT_MODULES["plain/convert"](),
      GMT_MODULES["plain/format"](),
    ]);
    return {
      crescent: pickTyped<CrescentModule, CrescentName>(
        crescent,
        CRESCENT_NAMES,
      ),
      plain: {
        ...pickTyped<PlainCalculate, (typeof CALCULATE_NAMES)[number]>(
          calculate,
          CALCULATE_NAMES,
        ),
        ...pickTyped<PlainValidate, "isValidDate">(validate, ["isValidDate"]),
        ...pickTyped<PlainFormat, "formatDate">(format, ["formatDate"]),
      },
      ...pickTyped<PlainConvert, "buildCalendarDateFromYear">(convert, [
        "buildCalendarDateFromYear",
      ]),
    };
  } catch (cause) {
    throw cause instanceof WidgetLoadError ? cause : new WidgetLoadError(cause);
  }
}
