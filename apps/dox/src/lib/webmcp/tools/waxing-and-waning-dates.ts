/**
 * WebMCP tool for `/tools/waxing-and-waning-dates/`: a Burmese day written by its fortnight and
 * the ISO date it is, read the way the page reads it, from the same `fortnightFacts` the page's
 * redraw calls. Its `calls` are the lines the page's calls frame prints.
 */
import { loadCalendricalLib } from "../../calendrical-lib";
import { showWaxingAndWaningDatesInput } from "../../dox-tool-schemas";
import { fortnightFacts } from "../../waxing-and-waning-dates";
import {
  FORTNIGHT_PRESETS,
  inputOf,
  permalinkOf,
  readArgs,
} from "../../waxing-and-waning-dates-state";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

if (FORTNIGHT_PRESETS[0] === undefined) {
  throw new Error("waxing-and-waning-dates: no presets");
}

export const def = definePageTool({
  page: "waxing-and-waning-dates",
  name: "read_burmese_fortnight_date",
  title: "Waxing and Waning Dates",
  doxTool: "showWaxingAndWaningDates",
  returns:
    "status (found, no-date for a day the month or year lacks, out-of-range for a year the library does not read, or refused for text it refuses), iso (the ISO date, when found), written (month code, moon phase and fortnight day, when found), day (the day of the month, when found), moonPhase, fortnightDay, monthDays (every day of the month as the library read it: day, ISO date, moonPhase, fortnightDay) and calls (every call made, in order)",
  calls: [
    "buildDateFromBurmeseCalendarYear",
    "convertDateToBurmeseCalendar",
    "formatDate",
  ],
  input: showWaxingAndWaningDatesInput,
  example: { preset: "m12-waxing-5" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCalendricalLib, signal);
    const state = readArgs(args);
    const facts = fortnightFacts(lib, inputOf(state));
    const month =
      facts.kind === "found" || facts.kind === "no-date"
        ? facts.month.days
        : [];
    const result = {
      status: facts.kind,
      ...(facts.kind === "found"
        ? {
            iso: facts.iso,
            written: facts.written,
            day: facts.reading.day,
            moonPhase: facts.reading.moonPhase,
            fortnightDay: facts.reading.fortnightDay,
          }
        : {}),
      monthDays: month,
      calls: facts.calls,
    };
    return {
      input: { ...args, ...state },
      result: jsonSafe(result),
      notes: [],
      link: encodeWidgetPermalink(
        "waxing-and-waning-dates",
        permalinkOf(state),
      ),
    };
  },
});

export default toModelContextTool(def);
