/**
 * WebMCP tool for `/tools/fixed-feast-finder/`: where one month code and day fall in a year in the
 * Gregorian, Julian and Revised Julian calendars, read the way the page reads it, from the same
 * `feastFacts` the page's redraw calls. The scan of the years around it and the printed calls are
 * not part of it.
 */
import { showFixedFeastFinderInput } from "../../dox-tool-schemas";
import {
  FEAST_PRESETS,
  chosenYear,
  feastFacts,
  inYearText,
  loadFeastLib,
  permalinkOf,
  readArgs,
} from "../../fixed-feast-finder";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

if (FEAST_PRESETS[0] === undefined) {
  throw new Error("fixed-feast-finder: no presets");
}

export const def = definePageTool({
  page: "fixed-feast-finder",
  name: "find_fixed_feast_dates",
  title: "Fixed Feast Finder",
  doxTool: "showFixedFeastFinder",
  returns:
    "year (the year read, or null for text the library refuses) and calendars (one per calendar: valid, whether the library accepts the month code and day, dates, the ISO dates it falls on in that year, none, one or two, and reads, the same in words in the locale)",
  calls: [
    "isValidHolidayRule",
    "holidayDates",
    "formatDate",
    "convertDateToJulianCalendar",
    "buildDateFromJulianCalendarYear",
    "convertDateToRevisedJulianCalendar",
    "buildDateFromRevisedJulianCalendarYear",
  ],
  input: showFixedFeastFinderInput,
  example: { preset: "dec-25-1100" },
  async run(args, signal) {
    const lib = await loadLibFor(loadFeastLib, signal);
    const state = readArgs(args);
    const facts = feastFacts(lib, state);
    const calendars =
      facts.kind === "refused"
        ? []
        : facts.lanes.map((lane) => ({
            calendar: lane.row,
            valid: lane.valid,
            dates: lane.inYear,
            reads: lane.valid ? inYearText(lib, lane.inYear, state.locale) : "",
          }));
    return {
      input: { ...args, ...state },
      result: jsonSafe({ year: chosenYear(state.year), calendars }),
      notes: [],
      link: encodeWidgetPermalink("fixed-feast-finder", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
