/**
 * WebMCP tool for `/tools/pawukon-cycle-map/`: one day's place in the Pawukon, the first and last
 * dates of its 210-day cycle and the dates of that cycle that fall on the chosen week days, read
 * by the same `cycleReader` the page's redraw calls. Its `calls` are the lines the page's calls
 * frame prints.
 */
import { showPawukonCycleMapInput } from "../../dox-tool-schemas";
import {
  callText,
  countText,
  cycleReader,
  matchesOf,
  permalinkOf,
  readArgs,
} from "../../pawukon-cycle-map";
import { loadPawukonLib } from "../../pawukon-lib";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { readersDate } from "../../year-input";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "pawukon-cycle-map",
  name: "read_pawukon_cycle",
  title: "Pawukon Cycle Map",
  doxTool: "showPawukonCycleMap",
  returns:
    "date, day (the Pawukon reading, or null), first and last (its cycle's ends, empty where none), matches (dates on the chosen week days), count and calls",
  calls: [
    "convertDateToBalinesePawukon",
    "buildDateFromBalinesePawukonOnOrBefore",
    "buildDateFromBalinesePawukonOnOrAfter",
    "addDate",
    "getToday",
  ],
  input: showPawukonCycleMapInput,
  example: { preset: "kajeng-kliwon" },
  async run(args, signal) {
    const lib = await loadLibFor(loadPawukonLib, signal);
    const state = readArgs(args, readersDate());
    const facts = cycleReader(lib)(state.date);
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        date: facts.date,
        day: facts.day,
        first: facts.first,
        last: facts.last,
        matches: matchesOf(facts.days, state).map((d) => d.date),
        count: countText(facts, state),
        calls: callText(facts, state).split("\n"),
      }),
      notes:
        facts.day === null ? ["The date is not one the library reads."] : [],
      link: encodeWidgetPermalink("pawukon-cycle-map", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
