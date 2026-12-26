/**
 * WebMCP tool for `/tools/crescent-month-starts/`: the twelve months of a year under the sources
 * a state names, read by the same `monthStarts` the page draws from. Its `calls` are the lines
 * the page's calls frame prints for a month.
 */
import { printCalls } from "../../calendrical-text";
import { loadCrescentLib } from "../../crescent-lib";
import { monthStarts } from "../../crescent-month-starts";
import {
  filled,
  inputOf,
  permalinkOf,
  readArgs,
} from "../../crescent-month-starts-state";
import { showCrescentMonthStartsInput } from "../../dox-tool-schemas";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { createSlicer } from "../../yield-to-main";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "crescent-month-starts",
  name: "read_crescent_month_starts",
  title: "Crescent Month Starts",
  doxTool: "showCrescentMonthStarts",
  returns:
    "refused (true when the library reads no such year) and months: for each of the twelve, month (code), starts (source label, status date, no-date, refused or no-table, start as an ISO date or empty, daysInMonth), daysBetween (from the earliest start to the latest, or null) and calls (every call made)",
  calls: [
    "buildDateFromIslamicCrescentCalendarYear",
    "convertDateToIslamicCrescentCalendar",
    "buildCalendarDateFromYear",
    "diffDate",
    "getToday",
  ],
  input: showCrescentMonthStartsInput,
  example: { preset: "same-numbers-two-days" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCrescentLib, signal);
    const state = filled(lib, readArgs(args));
    const facts = await monthStarts(
      lib,
      inputOf(state),
      signal,
      createSlicer(),
    );
    signal.throwIfAborted();
    const months =
      facts === null || facts.year === null
        ? []
        : facts.months.map((month) => ({
            month: month.code,
            starts: month.starts.map((s, i) => ({
              source: facts.sources[i]!.label,
              status: s.status,
              start: s.start,
              daysInMonth: s.daysInMonth,
            })),
            daysBetween: month.daysBetween,
            calls: printCalls(month.calls).split("\n"),
          }));
    return {
      input: { ...args, ...state },
      result: jsonSafe({ refused: months.length === 0, months }),
      notes: [],
      link: encodeWidgetPermalink("crescent-month-starts", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
