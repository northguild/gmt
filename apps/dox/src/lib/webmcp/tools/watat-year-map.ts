/**
 * WebMCP tool for `/tools/watat-year-map/`: a window of Burmese years sorted into common, watat
 * and big watat, and the chosen year's months and length, read the way the page reads them, from
 * the same `watatWindow` and `watatYear` the page's redraw calls. Its `calls` are the lines the
 * page's calls frame prints.
 */
import { loadCalendricalLib } from "../../calendrical-lib";
import { showWatatYearMapInput } from "../../dox-tool-schemas";
import { watatWindow, watatYear } from "../../watat-year-map";
import { permalinkOf, readArgs } from "../../watat-year-map-state";
import { yearNumber } from "../../year-input";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "watat-year-map",
  name: "read_watat_year_map",
  title: "Watat Year Map",
  doxTool: "showWatatYearMap",
  returns:
    "window (null when the first year is no whole number: firstYear, lastYear, counts of common, watat, bigWatat and none, and the years of each watat and bigWatat), year (null when the chosen text is no whole number), outOfRange (true for a whole year the library does not read), kind (common, watat or bigWatat), daysInYear, months (code, first ISO date, days) and calls (every call made for the chosen year, in order)",
  calls: [
    "buildDateFromBurmeseCalendarYear",
    "convertDateToBurmeseCalendar",
    "addDate",
    "diffDate",
    "addDateInBurmeseCalendar",
  ],
  input: showWatatYearMapInput,
  example: { preset: "since-1312" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCalendricalLib, signal);
    const state = readArgs(args);
    const first = yearNumber(state.firstYear);
    const read = Number.isInteger(first)
      ? await watatWindow(lib, { firstYear: first }, signal)
      : null;
    const cells = read?.rows.flat() ?? [];
    const yearsOf = (kind: string) =>
      cells.filter((c) => c.kind === kind).map((c) => c.year);
    const window =
      read === null
        ? null
        : {
            firstYear: read.firstYear,
            lastYear: cells[cells.length - 1]!.year,
            counts: {
              common: read.counts.common,
              watat: read.counts.watat,
              bigWatat: read.counts["big watat"],
              none: read.counts.none,
            },
            watat: yearsOf("watat"),
            bigWatat: yearsOf("big watat"),
          };
    const facts = watatYear(lib, yearNumber(state.chosen));
    const chosen =
      facts.kind === "ready"
        ? {
            year: facts.year,
            kind:
              facts.cell.kind === "big watat" ? "bigWatat" : facts.cell.kind,
            daysInYear: facts.daysInYear,
            months: facts.months.map((m) => ({
              code: m.code,
              first: m.first,
              days: m.days,
            })),
            calls: facts.calls,
          }
        : { year: null, outOfRange: facts.kind === "out-of-range", calls: [] };
    return {
      input: { ...args, ...state },
      result: jsonSafe({ window, ...chosen }),
      notes: [],
      link: encodeWidgetPermalink("watat-year-map", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
