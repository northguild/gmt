/**
 * WebMCP tool for `/tools/gtfs-trip-board/`: one trip's stop rows read as instants on a service
 * date in the agency's zone, beside the wrong reading a stop's own zone gives and each leg's
 * length, from the same `computeTrip` the page's redraw calls.
 */
import { showGtfsTripBoardInput } from "../../dox-tool-schemas";
import {
  computeTrip,
  MAX_STOPS,
  PRESETS,
  permalinkOf,
  readArgs,
} from "../../gtfs-trip-board";
import { loadTripBoardLib } from "../../rail-lib";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

const first = PRESETS[0];
if (!first) throw new Error("gtfs-trip-board: no presets");

export const def = definePageTool({
  page: "gtfs-trip-board",
  name: "convert_gtfs_trip_times",
  title: "GTFS Trip Board",
  doxTool: "showGtfsTripBoard",
  returns:
    "Per stop row: arrival and departure UTC instants in the agency zone, the wrong stop-zone reading and the leg length; notes name skipped rows",
  calls: [
    "gtfsToInstant",
    "diffUtc",
    "classifyLocal",
    "convertUtcToPlainDate",
    "convertUtcToZoned",
    "diffDateTime",
    "getDstTransitions",
    "isBetweenUtc",
    "isValidGtfsTime",
    "parseYearFromDate",
  ],
  rules: [
    "Give rows, date, zone or preset.",
    `Only the first ${MAX_STOPS} rows are read.`,
  ],
  input: showGtfsTripBoardInput,
  example: {
    stopTimes: first.rows,
    date: first.date,
    zone: first.zone,
  },
  async run(args, signal) {
    const lib = await loadLibFor(loadTripBoardLib, signal);
    const state = readArgs(args);
    const result = computeTrip(lib, state);
    return {
      input: args,
      result: jsonSafe(result),
      notes: result.notes,
      link: encodeWidgetPermalink("gtfstrip", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
