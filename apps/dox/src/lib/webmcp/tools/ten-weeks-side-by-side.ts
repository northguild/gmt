/**
 * WebMCP tool for `/tools/ten-weeks-side-by-side/`: one day's number and name in each of the ten
 * weeks of the Pawukon, read by the same `tenWeeksReader` the page's redraw calls. Its `calls` are
 * the lines the page's calls frame prints for a date it was given.
 */
import { WEEKS, WUKU } from "~/data/pawukon-names";
import { showTenWeeksSideBySideInput } from "../../dox-tool-schemas";
import { loadPawukonLib } from "../../pawukon-lib";
import {
  callText,
  permalinkOf,
  readArgs,
  tenWeeksReader,
} from "../../ten-weeks-side-by-side";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { readersDate } from "../../year-input";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "ten-weeks-side-by-side",
  name: "read_ten_balinese_weeks",
  title: "Ten Weeks Side by Side",
  doxTool: "showTenWeeksSideBySide",
  returns:
    "date, wuku and wukuName, dayOfCycle, weeks (the ten weeks, each with its number and name, null where the date has no day in the 1-day week) and calls",
  calls: [
    "convertDateToBalinesePawukon",
    "buildDateFromBalinesePawukonOnOrBefore",
    "buildDateFromBalinesePawukonOnOrAfter",
    "addDate",
    "diffDate",
    "parseDayFromDate",
    "getToday",
  ],
  input: showTenWeeksSideBySideInput,
  example: { preset: "three-days-held" },
  async run(args, signal) {
    const lib = await loadLibFor(loadPawukonLib, signal);
    const state = readArgs(args, readersDate());
    const reader = tenWeeksReader(lib);
    const facts = reader.read(state.date);
    const { day } = facts;
    const window = day === null ? null : reader.windowOf(state.date, day);
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        date: state.date,
        wuku: day?.wuku ?? null,
        wukuName: day === null ? "" : WUKU.nameOf(day.wuku),
        dayOfCycle: day?.day ?? null,
        weeks:
          day === null
            ? []
            : WEEKS.map((week) => {
                const number = day[week.field] ?? null;
                return {
                  week: week.label,
                  number,
                  name: number === null ? null : week.days.nameOf(number),
                };
              }),
        calls: callText(facts, window).split("\n"),
      }),
      notes: day === null ? ["The date is not one the library reads."] : [],
      link: encodeWidgetPermalink("ten-weeks-side-by-side", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
