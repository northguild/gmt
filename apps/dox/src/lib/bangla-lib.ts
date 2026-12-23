/**
 * The library a Bangla calendar tool calls: the five functions of the module, the calendar
 * functions of `loadCalendarLib` and the day parser `isoDayWindow` needs. A module that fails to
 * load, or a name it no longer exports, becomes a `WidgetLoadError` rather than a dead control.
 */
import { loadCalendarLib, type CalendarLib } from "./calendar-lib";
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";
import { WidgetLoadError } from "./widget-mount";

type BanglaModule = typeof import("@northguild/gmt/calendrical/bangla");
type Parse = typeof import("@northguild/gmt/plain/parse");
type Compare = typeof import("@northguild/gmt/plain/compare");

const BANGLA_NAMES = [
  "addDateInBanglaCalendar",
  "diffDateAsDurationInBanglaCalendar",
  "subtractDateInBanglaCalendar",
  "buildDateFromBanglaCalendarYear",
  "convertDateToBanglaCalendar",
] as const;
type BanglaName = (typeof BANGLA_NAMES)[number];

export interface BanglaLib {
  bangla: Pick<BanglaModule, BanglaName>;
  calendar: CalendarLib;
  parseDayFromDate: Parse["parseDayFromDate"];
  isBeforeDate: Compare["isBeforeDate"];
  /** What `isoDayWindow` takes. */
  days: Pick<CalendarLib, "addDate" | "diffDate"> &
    Pick<Parse, "parseDayFromDate">;
}

export async function loadBanglaLib(): Promise<BanglaLib> {
  try {
    const [bangla, calendar, parse, compare] = await Promise.all([
      GMT_MODULES["calendrical/bangla"](),
      loadCalendarLib(),
      GMT_MODULES["plain/parse"](),
      GMT_MODULES["plain/compare"](),
    ]);
    const { isBeforeDate } = pickTyped<Compare, "isBeforeDate">(compare, [
      "isBeforeDate",
    ]);
    const { parseDayFromDate } = pickTyped<Parse, "parseDayFromDate">(parse, [
      "parseDayFromDate",
    ]);
    return {
      bangla: pickTyped<BanglaModule, BanglaName>(bangla, BANGLA_NAMES),
      calendar,
      parseDayFromDate,
      isBeforeDate,
      days: {
        addDate: calendar.addDate,
        diffDate: calendar.diffDate,
        parseDayFromDate,
      },
    };
  } catch (cause) {
    throw cause instanceof WidgetLoadError ? cause : new WidgetLoadError(cause);
  }
}
