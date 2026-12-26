/**
 * WebMCP tool for `/tools/maya-twin-wheels/`: the Calendar Round window that ends at a date, the
 * size of each ring, and what the chosen day of the window reads, from the same `wheelsFacts` and
 * `dayFacts` the page's redraw calls. Its `calls` are the lines the page's calls frame prints.
 */
import { loadMayaLib } from "../../maya-lib";
import { showMayaTwinWheelsInput } from "../../dox-tool-schemas";
import {
  WHEELS_PRESETS,
  dayFacts,
  permalinkOf,
  readArgs,
  wheelsFacts,
} from "../../maya-twin-wheels";
import { readersDate } from "../../year-input";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

if (WHEELS_PRESETS[0] === undefined) {
  throw new Error("maya-twin-wheels: no presets");
}

export const def = definePageTool({
  page: "maya-twin-wheels",
  name: "read_maya_twin_wheels",
  title: "Maya Twin Wheels",
  doxTool: "showMayaTwinWheels",
  returns:
    "window (null when the end date or correlation is refused or no earlier Calendar Round is in range: start, end, span in days, sizes of the Tzolkʼin and Haabʼ rings, and the pair both ends carry), day (the chosen day of the window: its number, ISO date, Long Count, Tzolkʼin and Haabʼ, the places each ring has turned, and the latest earlier date of the same pair) and calls (every call made, in order, as printed beside the tool)",
  calls: [
    "convertDateToMayaLongCount",
    "convertDateToMayaTzolkin",
    "convertDateToMayaHaab",
    "buildDateFromMayaCalendarRound",
    "buildDateFromMayaTzolkin",
    "buildDateFromMayaHaab",
    "addDate",
    "subtractDate",
    "diffDate",
    "getToday",
  ],
  input: showMayaTwinWheelsInput,
  example: { preset: "thirteen-baktun" },
  async run(args, signal) {
    const lib = await loadLibFor(loadMayaLib, signal);
    const today = readersDate();
    const state = readArgs(args, today);
    const wheels = wheelsFacts(lib, state);
    const notes: string[] = [];
    let result: Record<string, unknown>;
    if (wheels.kind !== "ready") {
      result = {
        window: null,
        day: null,
        calls: "calls" in wheels ? wheels.calls : [],
      };
      notes.push(
        wheels.kind === "idle"
          ? "No earlier Calendar Round is in range for this date."
          : wheels.kind === "end-refused"
            ? "The end date is not a date the library reads."
            : wheels.kind === "correlation-refused"
              ? "The library refused the correlation."
              : "Name an end date and a correlation as numbers.",
      );
    } else {
      const day = Math.min(state.day, wheels.span);
      const facts = dayFacts(lib, wheels, day);
      result = {
        window: {
          start: wheels.start,
          end: wheels.end,
          span: wheels.span,
          sizes: wheels.sizes,
          pair: wheels.pair,
        },
        day:
          facts === null
            ? null
            : {
                day,
                iso: facts.iso,
                longCount: facts.reading.longCount,
                tzolkin: facts.reading.tzolkin,
                haab: facts.reading.haab,
                turned: facts.at,
                previousRound: facts.previousRound,
              },
        calls:
          facts === null ? wheels.calls : [...wheels.calls, ...facts.calls],
      };
    }
    return {
      input: { ...args, ...state },
      result: jsonSafe(result),
      notes,
      link: encodeWidgetPermalink(
        "maya-twin-wheels",
        permalinkOf(state, today),
      ),
    };
  },
});

export default toModelContextTool(def);
