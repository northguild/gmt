/**
 * WebMCP tool for `/tools/long-count-odometer/`: a Long Count under a correlation, its three
 * counts, what one of each place is in days, and the count each place's step up and step down
 * lands on, read the way the page reads them, from the same `odometerFacts` and `stepFacts` the
 * page's redraw and its buttons call. Its `calls` are the lines the page's calls frame prints.
 */
import { showLongCountOdometerInput } from "../../dox-tool-schemas";
import {
  PLACE_UNITS,
  odometerFacts,
  permalinkOf,
  readArgs,
  stepFacts,
  type OdometerFacts,
  type StepFacts,
} from "../../long-count-odometer";
import { loadMayaLib } from "../../maya-lib";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

const landed = (step: StepFacts): string | null =>
  step.kind === "stepped" ? step.to.longCount : null;

const NOTES: Partial<Record<OdometerFacts["kind"], string>> = {
  blank: "Both a Long Count and a correlation are needed.",
  "not-a-number": "The correlation is not a whole number.",
  "correlation-refused": "The library refused this correlation.",
  "long-count-refused": "The library refused this Long Count.",
  "out-of-range":
    "This Long Count has no day under this correlation inside the library's range.",
};

export const def = definePageTool({
  page: "long-count-odometer",
  name: "compute_long_count_steps",
  title: "Long Count Odometer",
  doxTool: "showLongCountOdometer",
  returns:
    "status (read, or the reason there is no reading), longCount, iso (the day), tzolkin, haab, places (the five places as the library writes them), placeDays (for each place, the days one of it is worth, or null), steps (for each place, the Long Count after one step up and after one step down, or null where a step has no day) and calls (every call made, in order, as printed beside the tool)",
  calls: [
    "buildDateFromMayaLongCount",
    "convertDateToMayaLongCount",
    "convertDateToMayaTzolkin",
    "convertDateToMayaHaab",
    "addDate",
    "subtractDate",
    "diffDate",
  ],
  input: showLongCountOdometerInput,
  example: { preset: "thirteen-baktun" },
  async run(args, signal) {
    const lib = await loadLibFor(loadMayaLib, signal);
    const state = readArgs(lib, args);
    const facts = odometerFacts(lib, state);
    const result =
      facts.kind === "read"
        ? {
            status: "read",
            longCount: facts.longCount,
            iso: facts.iso,
            tzolkin: facts.reading.tzolkin,
            haab: facts.reading.haab,
            places: facts.places,
            placeDays: facts.placeValues.map((v) => ({
              place: v.place,
              days: v.days,
            })),
            steps: PLACE_UNITS.map(({ place }, i) => ({
              place,
              up: landed(stepFacts(lib, state, i, 1)),
              down: landed(stepFacts(lib, state, i, -1)),
            })),
            calls: facts.calls,
          }
        : { status: facts.kind, calls: "calls" in facts ? facts.calls : [] };
    const note = NOTES[facts.kind];
    return {
      input: { ...args, ...state },
      result: jsonSafe(result),
      notes: note === undefined ? [] : [note],
      link: encodeWidgetPermalink(
        "long-count-odometer",
        permalinkOf(lib, state),
      ),
    };
  },
});

export default toModelContextTool(def);
