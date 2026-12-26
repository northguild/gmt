/**
 * WebMCP tool for `/tools/lunar-new-year-finder/`: the New Years, the leap month and the months of
 * a year read the way the page reads them, from the same `buildModel` the page's redraw calls.
 * The printed calls and the whole-slider check are not part of it.
 */
import { loadCalendarLib } from "../../calendar-lib";
import { showLunarNewYearFinderInput } from "../../dox-tool-schemas";
import {
  buildModel,
  LUNAR_PRESETS,
  permalinkOf,
  readArgs,
} from "../../lunar-new-year-finder";
import { nativeTemporal } from "../../native-temporal";
import { readersYear } from "../../year-input";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

const first = LUNAR_PRESETS[0];
if (first === undefined) throw new Error("lunar-new-year-finder: no presets");

export const defaultYearNote = (year: string): string =>
  `No year was given, so the current year ${year} was used.`;

const noNativeNote =
  "This browser has no built-in Temporal, so the browser's dates are not read.";

export const def = definePageTool({
  page: "lunar-new-year-finder",
  name: "find_lunar_new_year",
  title: "Lunar New Year Finder",
  doxTool: "showLunarNewYearFinder",
  returns:
    "chineseNewYear and seollal (each an ISO date and a weekday, null when the library places none), leapMonth (the month code, null when the year has none), months (the strip calendar's months, each with its code, first day and length) and browser (this browser's Temporal date for each New Year and whether it matches GMT's)",
  calls: [
    "buildCalendarDateFromYear",
    "convertDateToCalendar",
    "formatDate",
    "addDate",
    "parseMonthCodeFromCalendarDate",
    "parseYearFromCalendarDate",
    "diffDate",
    "getToday",
  ],
  input: showLunarNewYearFinderInput,
  example: { year: 2030 },
  async run(args, signal) {
    const lib = await loadLibFor(loadCalendarLib, signal);
    const thisYear = readersYear();
    const state = readArgs(args, thisYear);
    const native = nativeTemporal();
    const model = buildModel(lib, native, state);
    const notes: string[] = [];
    if (args.year === undefined) notes.push(defaultYearNote(state.year));
    if (native === null) notes.push(noNativeNote);
    return {
      input: { ...args, year: Number(state.year), calendar: state.calendar },
      result: jsonSafe({
        chineseNewYear: model.years.chinese,
        seollal: model.years.dangi,
        leapMonth: model.leap,
        months: model.months,
        browser: model.native,
      }),
      notes,
      link: encodeWidgetPermalink(
        "lunar-new-year",
        permalinkOf(state, thisYear),
      ),
    };
  },
});

export default toModelContextTool(def);
