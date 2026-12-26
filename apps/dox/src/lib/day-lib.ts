/**
 * The part of a calendar tool's library that no calendar owns: the calendar functions of
 * `loadCalendarLib`, the day parser and comparisons, and what `isoDayWindow` takes. A module that
 * fails to load, or a name it no longer exports, becomes a `WidgetLoadError` rather than a dead
 * control, for these and for the tool's own names alike.
 */
import { loadCalendarLib, type CalendarLib } from "./calendar-lib";
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";
import { WidgetLoadError } from "./widget-mount";

type Parse = typeof import("@northguild/gmt/plain/parse");
type Compare = typeof import("@northguild/gmt/plain/compare");

export interface DayLib {
  calendar: CalendarLib;
  parseDayFromDate: Parse["parseDayFromDate"];
  isBeforeDate: Compare["isBeforeDate"];
  isAfterDate: Compare["isAfterDate"];
  /** What `isoDayWindow` takes. */
  days: Pick<CalendarLib, "addDate" | "diffDate"> &
    Pick<Parse, "parseDayFromDate">;
}

/** `own` loads what the tool alone calls; it is loaded beside the shared functions. */
export async function loadDayLib<T>(
  own: () => Promise<T>,
): Promise<T & DayLib> {
  try {
    const [picked, calendar, parse, compare] = await Promise.all([
      own(),
      loadCalendarLib(),
      GMT_MODULES["plain/parse"](),
      GMT_MODULES["plain/compare"](),
    ]);
    const { isBeforeDate, isAfterDate } = pickTyped<
      Compare,
      "isBeforeDate" | "isAfterDate"
    >(compare, ["isBeforeDate", "isAfterDate"]);
    const { parseDayFromDate } = pickTyped<Parse, "parseDayFromDate">(parse, [
      "parseDayFromDate",
    ]);
    return {
      ...picked,
      calendar,
      parseDayFromDate,
      isBeforeDate,
      isAfterDate,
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
