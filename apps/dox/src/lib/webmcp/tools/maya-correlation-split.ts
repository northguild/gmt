/**
 * WebMCP tool for `/tools/maya-correlation-split/`: one ISO date or Long Count read under two
 * correlations, and the day shift between the two readings, from the same `splitFacts` the page's
 * redraw calls. Its `calls` are the lines the page's calls frame prints.
 */
import { showMayaCorrelationSplitInput } from "../../dox-tool-schemas";
import { loadMayaLib } from "../../maya-lib";
import {
  permalinkOf,
  readArgs,
  shiftSentence,
  splitCalls,
  splitFacts,
  type Column,
} from "../../maya-correlation-split";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

/** One column as the page reads it: its day, or the reason it has none. */
function columnOf(column: Column) {
  if (column.kind === "read") {
    return {
      kind: "read",
      iso: column.iso,
      longCount: column.reading.longCount,
      tzolkin: column.reading.tzolkin,
      haab: column.reading.haab,
    };
  }
  return { kind: column.kind };
}

export const def = definePageTool({
  page: "maya-correlation-split",
  name: "read_maya_correlation_split",
  title: "Maya Correlation Split",
  doxTool: "showMayaCorrelationSplit",
  returns:
    "a and b (one per correlation: kind read, blank, not-a-number, correlation-refused, value-refused or out-of-range; a read one carries iso, longCount, tzolkin and haab), shift (days: B minus A in days, positive when B is later, null when a column has no reading; text: the shift in words) and calls (every call made, in order, as printed beside the tool)",
  calls: [
    "convertDateToMayaLongCount",
    "convertDateToMayaTzolkin",
    "convertDateToMayaHaab",
    "buildDateFromMayaLongCount",
    "addDate",
    "diffDate",
    "getToday",
  ],
  input: showMayaCorrelationSplitInput,
  example: { preset: "end-of-13th-baktun" },
  async run(args, signal) {
    const lib = await loadLibFor(loadMayaLib, signal);
    const state = readArgs(args);
    const facts = splitFacts(lib, state);
    const result = {
      a: columnOf(facts.a),
      b: columnOf(facts.b),
      shift: {
        days: facts.shift.kind === "days" ? facts.shift.days : null,
        text: shiftSentence(facts.shift),
      },
      calls: splitCalls(facts),
    };
    return {
      input: { ...args, ...state },
      result: jsonSafe(result),
      notes:
        facts.shift.kind === "none" && facts.shift.why === "no-day-under-b"
          ? ["No day falls under correlation B for this Long Count."]
          : [],
      link: encodeWidgetPermalink("maya-correlation-split", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
