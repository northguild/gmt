/**
 * WebMCP tool for `/tools/where-29-february-goes/`: 29 February of one year in every calendar of
 * the page, read by the same `leapFacts` the page's redraw calls. It reports every calendar and
 * calls none a reference.
 */
import { showWhere29FebruaryGoesInput } from "../../dox-tool-schemas";
import {
  leapFacts,
  leapReport,
  permalinkOf,
  readArgs,
} from "../../where-29-february-goes";
import { LANES, loadLeapLib } from "../../where-29-february-goes-lib";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { leapYearAtOrBefore, readersYear } from "../../year-input";
import { functionCalendar, whereXIs } from "../calendar-calls";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "where-29-february-goes",
  name: "compare_29_february_in_calendars",
  title: "Where 29 February Goes",
  doxTool: "showWhere29FebruaryGoes",
  returns:
    "year, has29February and, for a leap year, calendars: each one's date on 29 February (null where it has none), how many days from 20 February to 20 April it names differently from the year before (null where no day can be compared), and the ISO day from which it agrees again; null when the text is no year the library reads",
  calls: [
    "isLeapYear",
    "addDate",
    "diffDate",
    "parseDayFromDate",
    "convertDateToBanglaCalendar",
    "getToday",
    "convertDateToXCalendar",
    whereXIs(
      LANES.flatMap((lane) =>
        lane.module === undefined ? [] : [functionCalendar(lane.module)],
      ),
    ),
  ],
  input: showWhere29FebruaryGoesInput,
  example: { year: 2024 },
  async run(args, signal) {
    const lib = await loadLibFor(loadLeapLib, signal);
    const year = readersYear();
    const state = readArgs(
      args,
      String(leapYearAtOrBefore(lib.isLeapYear, year) ?? year),
    );
    const report = leapReport(lib.lanes, leapFacts(lib, state));
    return {
      input: { ...args, ...state },
      result: jsonSafe(report),
      notes:
        report === null
          ? ["The library reads no year from this text."]
          : report.has29February
            ? []
            : [`${report.year} has no 29 February.`],
      link: encodeWidgetPermalink("where-29-february-goes", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
