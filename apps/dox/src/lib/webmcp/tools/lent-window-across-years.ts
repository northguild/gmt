/**
 * WebMCP tool for `/tools/lent-window-across-years/`: the window between two Burmese lunar dates
 * in eight years, read the way the page reads it, from the same `lentWindow` the page's redraw
 * calls. Its `calls` are the lines the page's calls frame prints.
 */
import { loadCalendricalLib } from "../../calendrical-lib";
import { printCalls } from "../../calendrical-text";
import { showLentWindowInput } from "../../dox-tool-schemas";
import { lentWindow } from "../../lent-window";
import { inputOf, permalinkOf, readArgs } from "../../lent-window-state";
import { yearNumber } from "../../year-input";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "lent-window-across-years",
  name: "read_lent_window",
  title: "Lent Window Across Years",
  doxTool: "showLentWindow",
  returns:
    "refused (true when no window could be read), chosen (the chosen year), and for each of eight years: year, from and to (ISO dates, empty when the year has no such date), days, months, addLands (adding the months to the start lands on the end), month (place in the year) and monthCode of the start, leap (the extra month: first ISO date, place, code, and the code after it, or null) and calls (every call made, in order)",
  calls: [
    "buildDateFromBurmeseCalendarYear",
    "diffDateAsDurationInBurmeseCalendar",
    "addDateInBurmeseCalendar",
    "convertDateToBurmeseCalendar",
    "diffDate",
    "addDate",
    "formatDate",
    "startOfDate",
  ],
  input: showLentWindowInput,
  example: { preset: "from-1374" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCalendricalLib, signal);
    const state = readArgs(args);
    const facts = await lentWindow(lib, inputOf(state), signal);
    const chosen = yearNumber(state.chosen);
    const years =
      facts?.kind === "ready"
        ? facts.years.map((y) => ({
            year: y.year,
            inRange: y.inRange,
            from: y.from,
            to: y.to,
            days: y.days,
            months: y.months,
            addLands: y.addLands,
            month: y.month,
            monthCode: y.monthCode,
            leap:
              y.leap === null
                ? null
                : {
                    from: y.leap.from,
                    month: y.leap.month,
                    monthCode: y.leap.monthCode,
                    nextCode: y.leap.nextCode,
                  },
            calls: printCalls(y.calls).split("\n"),
          }))
        : [];
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        refused: facts?.kind !== "ready",
        chosen: Number.isInteger(chosen) ? chosen : null,
        years,
      }),
      notes: [],
      link: encodeWidgetPermalink("lent-window", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
