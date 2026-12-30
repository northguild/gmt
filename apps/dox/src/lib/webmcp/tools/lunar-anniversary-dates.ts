/**
 * WebMCP tool for `/tools/lunar-anniversary-dates/`: the dates a lunar month and day fall on in
 * eight consecutive years in the Vietnamese and Chinese calendars, read the way the page reads
 * them, from the same `anniversary` the page's redraw calls. The printed calls are not part of it.
 */
import { showLunarAnniversaryDatesInput } from "../../dox-tool-schemas";
import {
  ANNIVERSARY_PRESETS,
  anniversary,
  permalinkOf,
  readArgs,
  scanYears,
  type KnownYears,
} from "../../lunar-anniversary-dates";
import { loadLunarLib } from "../../lunar-lib";
import { lunarReader } from "../../lunar-reader";
import { scanLunarYears } from "../../lunar-scan";
import { COMPARED } from "~/data/lunar-pair";
import { createSlicer } from "../../yield-to-main";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

if (ANNIVERSARY_PRESETS[0] === undefined) {
  throw new Error("lunar-anniversary-dates: no presets");
}

export const def = definePageTool({
  page: "lunar-anniversary-dates",
  name: "find_lunar_anniversaries",
  title: "Lunar Anniversary Dates",
  doxTool: "showLunarAnniversaryDates",
  returns:
    "rows (null when no first year is read; else eight years: the year, the ISO date in each calendar or null for no date, and the days between the two dates or null) and next (for a calendar that lacks the date in the first year, the next year it has one or null)",
  calls: [
    "isValidDate",
    "addDate",
    "diffDate",
    "formatDate",
    "addDateInVietnameseCalendar",
    "buildCalendarDateFromYear",
    "buildDateFromVietnameseCalendarYear",
    "convertDateToCalendar",
    "convertDateToVietnameseCalendar",
    "getToday",
    "parseMonthCodeFromCalendarDate",
    "parseYearFromCalendarDate",
  ],
  input: showLunarAnniversaryDatesInput,
  example: { preset: "new-year-2030" },
  async run(args, signal) {
    const lib = await loadLibFor(loadLunarLib, signal);
    const state = readArgs(args);
    const known: KnownYears = new Map();
    await scanLunarYears(
      COMPARED.map((id) => lunarReader(lib, id)),
      scanYears(),
      known,
      createSlicer(),
      signal,
    );
    const model = anniversary(lib, COMPARED, known, state);
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        calendars: COMPARED,
        rows:
          model === null
            ? null
            : model.rows.map((r) => ({
                year: r.year,
                dates: r.dates,
                daysApart: r.apart,
              })),
        next: model === null ? null : model.next,
      }),
      notes: model === null || model.note === null ? [] : [model.note],
      link: encodeWidgetPermalink(
        "lunar-anniversary-dates",
        permalinkOf(state),
      ),
    };
  },
});

export default toModelContextTool(def);
