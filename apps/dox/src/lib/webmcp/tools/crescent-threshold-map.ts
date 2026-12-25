/**
 * WebMCP tool for `/tools/crescent-threshold-map/`: the date one pair of values gives, and the map
 * of dates over both, read by the same `pointFacts` and `mapFacts` the page draws from. Its `calls`
 * are the lines the page's calls frame prints; `probeCount` is how many more drew the map.
 */
import { printCalls } from "../../calendrical-text";
import { loadCrescentLib } from "../../crescent-lib";
import { mapFacts, nextChange, pointFacts } from "../../crescent-threshold-map";
import { permalinkOf, readArgs } from "../../crescent-threshold-map-state";
import { EDGE_NOTE } from "../../crescent-threshold-map-note";
import { showCrescentThresholdMapInput } from "../../dox-tool-schemas";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { createSlicer } from "../../yield-to-main";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "crescent-threshold-map",
  name: "read_crescent_threshold_map",
  title: "Crescent Threshold Map",
  doxTool: "showCrescentThresholdMap",
  returns:
    "start (the first day of the month for the pair, empty when there is none), regions (each date on the map with the corners of its area as [elongation, altitude] in degrees; empty when the map cannot be read), nextChanges (the nearest changes from the pair, each with the axis, the value in degrees, whether the value is raised or lowered to get there, and the date there), note (what an edge is), calls (the call for the pair) and probeCount (the calls that drew the map)",
  calls: ["buildDateFromIslamicCrescentCalendarYear", "addDate"],
  input: showCrescentThresholdMapInput,
  example: { preset: "kuala-lumpur-1447-m09" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCrescentLib, signal);
    const state = readArgs(args);
    const facts = pointFacts(lib, state);
    const map = await mapFacts(lib, state, signal, createSlicer());
    signal.throwIfAborted();
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        start: map!.lost ? "" : (facts.start ?? ""),
        regions: map!.regions.map(({ start, corners }) => ({ start, corners })),
        nextChanges: (facts.point && nextChange(map!, facts.point)) || [],
        note: EDGE_NOTE,
        calls: facts.calls.length ? printCalls(facts.calls).split("\n") : [],
        probeCount: map!.probes,
      }),
      notes: [],
      link: encodeWidgetPermalink("crescent-threshold-map", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
