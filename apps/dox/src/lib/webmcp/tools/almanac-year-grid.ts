/**
 * WebMCP tool for `/tools/almanac-year-grid/`: a whole lunar year's months, with the numbers each
 * leaves out or prints twice, read by the same `gridFacts` the page's redraw calls. It returns the
 * months and totals, not a date for every cell. Its `calls` are the lines the page's calls frame
 * prints.
 */
import { gridFacts } from "../../almanac-year-grid";
import {
  YEAR_GRID_PRESETS,
  permalinkOf,
  readArgs,
} from "../../almanac-year-grid-state";
import { loadCalendricalLib } from "../../calendrical-lib";
import { showAlmanacYearGridInput } from "../../dox-tool-schemas";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

if (YEAR_GRID_PRESETS[0] === undefined) {
  throw new Error("almanac-year-grid: no presets");
}

export const def = definePageTool({
  page: "almanac-year-grid",
  name: "read_lunar_almanac_year",
  title: "Almanac Year Grid",
  doxTool: "showAlmanacYearGrid",
  returns:
    "status (ok, outside for a year the calendar does not hold, or refused for text it refuses), and when ok: year, months (each with code, first date, days, skipped numbers that name no date, and twice numbers that name two), totals (days, skipped, twice), rabjung, yearInRabjung, royalYear (Tibetan only), and calls (each with its result) for the chosen cell",
  calls: [
    "buildDateFromTibetanCalendarYear",
    "convertDateToTibetanCalendar",
    "buildDateFromMongolianCalendarYear",
    "convertDateToMongolianCalendar",
  ],
  input: showAlmanacYearGridInput,
  example: { preset: "tibetan-2024" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCalendricalLib, signal);
    const state = readArgs(args);
    const facts = gridFacts(lib, state);
    const result =
      facts.kind === "ok"
        ? {
            status: facts.kind,
            year: facts.grid.year,
            months: facts.grid.months.map((month) => ({
              code: month.code,
              first: month.first,
              days: month.days,
              skipped: month.numbers
                .filter((n) => n.kind === "skipped")
                .map((n) => n.number),
              twice: month.numbers
                .filter((n) => n.kind === "twice")
                .map((n) => n.number),
            })),
            totals: {
              days: facts.grid.days,
              skipped: facts.grid.skipped,
              twice: facts.grid.repeated,
            },
            rabjung: facts.grid.rabjung,
            yearInRabjung: facts.grid.yearInRabjung,
            ...(facts.grid.royalYear === ""
              ? {}
              : { royalYear: facts.grid.royalYear }),
            calls: facts.calls,
          }
        : { status: facts.kind };
    const notes =
      facts.kind === "ok" && facts.month.code !== state.month
        ? [`This year has no ${state.month}, so ${facts.month.code} is chosen.`]
        : [];
    return {
      input: { ...args, ...state },
      result: jsonSafe(result),
      notes,
      link: encodeWidgetPermalink(
        "almanac-year-grid",
        permalinkOf(
          facts.kind === "ok" ? { ...state, month: facts.month.code } : state,
        ),
      ),
    };
  },
});

export default toModelContextTool(def);
