/**
 * WebMCP tool for `/tools/bangla-anniversary-dates/`: a Bangla month and day in eight years, read
 * by the same `yearsFacts` the page's redraw calls. It reports every rule and prefers none.
 */
import { showBanglaAnniversaryDatesInput } from "../../dox-tool-schemas";
import {
  permalinkOf,
  readArgs,
  yearsFacts,
} from "../../bangla-anniversary-dates";
import { loadBanglaLib } from "../../bangla-lib";
import { RULES } from "../../bangla-reader";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "bangla-anniversary-dates",
  name: "list_bangla_anniversary_dates",
  title: "Bangla Anniversary Dates",
  doxTool: "showBanglaAnniversaryDates",
  returns:
    'years (eight Bangla years from the one given) and isoDates (their ISO dates under each of the 1988, 1994 and 2019 rules, "" where a rule has no such day that year); null when the year or the day is not a whole number',
  calls: ["buildDateFromBanglaCalendarYear", "formatDate"],
  input: showBanglaAnniversaryDatesInput,
  example: { year: 1430, monthCode: "M11", day: 30 },
  async run(args, signal) {
    const lib = await loadLibFor(loadBanglaLib, signal);
    const state = readArgs(args);
    const facts = yearsFacts(lib, state);
    return {
      input: { ...args, ...state },
      result: jsonSafe(
        facts && {
          years: facts.years,
          isoDates: Object.fromEntries(
            RULES.map((rule, i) => [rule, facts.isos[i]!]),
          ),
        },
      ),
      notes:
        facts === null ? ["The year or the day is not a whole number."] : [],
      link: encodeWidgetPermalink(
        "bangla-anniversary-dates",
        permalinkOf(state),
      ),
    };
  },
});

export default toModelContextTool(def);
