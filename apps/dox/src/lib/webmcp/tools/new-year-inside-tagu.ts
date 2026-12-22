/**
 * WebMCP tool for `/tools/new-year-inside-tagu/`: the first two months of a Burmese lunar year, the
 * days that still print the old year, New Year's Day and the cursor day, read the way the page
 * reads them, from the same `readingOf` the page's redraw calls. Its `calls` are the lines the
 * page's calls frame prints.
 */
import { loadCalendricalLib } from "../../calendrical-lib";
import { showNewYearInsideTaguInput } from "../../dox-tool-schemas";
import {
  YEAR_PRESETS,
  permalinkOf,
  readArgs,
} from "../../new-year-inside-tagu";
import {
  callsOf,
  printsOldYear,
  readingOf,
  yearReader,
} from "../../new-year-inside-tagu-read";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

if (YEAR_PRESETS[0] === undefined) {
  throw new Error("new-year-inside-tagu: no presets");
}

export const def = definePageTool({
  page: "new-year-inside-tagu",
  name: "read_burmese_new_year",
  title: "New Year Inside Tagu",
  doxTool: "showNewYearInsideTagu",
  returns:
    "year (null when the library refuses the text), outOfRange (true for a whole year it does not read), tagu1 (ISO date of M01 1), newYear (first ISO date that prints the lunar year), oldDays (days between them, which print the old year), stretch (every day of M01 and M02: ISO date, month code, day, year, solarYear, printsOldYear), cursor (the chosen day, counted from 1: position, ISO date, month code, day, year, solarYear) and calls (every call made, in order)",
  calls: [
    "buildDateFromBurmeseCalendarYear",
    "convertDateToBurmeseCalendar",
    "addDate",
    "diffDate",
  ],
  input: showNewYearInsideTaguInput,
  example: { preset: "printed-1385" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCalendricalLib, signal);
    const state = readArgs(args);
    const reading = readingOf(lib, yearReader(lib), state);
    const result =
      reading.kind === "ready"
        ? {
            year: reading.facts.year,
            tagu1: reading.facts.tagu1,
            newYear: reading.facts.newYear,
            oldDays: reading.facts.oldDays,
            stretch: reading.facts.stretch.map((d) => ({
              ...d,
              printsOldYear: printsOldYear(d),
            })),
            cursor: {
              position: reading.cursor.position,
              iso: reading.cursor.iso,
              monthCode: reading.cursor.monthCode,
              day: reading.cursor.day,
              year: reading.cursor.year,
              solarYear: reading.cursor.solarYear,
            },
            calls: callsOf(reading),
          }
        : {
            year: null,
            outOfRange: reading.kind === "out-of-range",
            calls: callsOf(reading),
          };
    return {
      input: { ...args, ...state },
      result: jsonSafe(result),
      notes: [],
      link: encodeWidgetPermalink("new-year-inside-tagu", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
