/**
 * WebMCP tool for `/tools/calendrical-arithmetic-bench/`: one add or subtract sum in ISO and in
 * the calendars Temporal has no id for, read the way the page reads it, from the same
 * `benchFacts` the page's redraw calls. The printed calls are not part of it.
 */
import { loadCalendricalLib } from "../../calendrical-lib";
import { publishedStatus } from "../../calendrical-published";
import {
  BENCH_PRESETS,
  benchFacts,
  permalinkOf,
  readArgs,
} from "../../calendrical-bench";
import { showCalendricalBenchInput } from "../../dox-tool-schemas";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { calendarCalls, PUBLISHED_STATUS } from "../calendar-calls";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

if (BENCH_PRESETS[0] === undefined) {
  throw new Error("calendrical-bench: no presets");
}

export const def = definePageTool({
  page: "calendrical-arithmetic-bench",
  name: "compute_calendar_arithmetic",
  title: "Calendrical Arithmetic Bench",
  doxTool: "showCalendricalBench",
  returns: `kind (done, start-refused, units-refused) and rows (ISO first: result (or empty), reading, difference, match with ISO; ${PUBLISHED_STATUS})`,
  argsSwaps: [
    ["start (an ISO date, as given)", "start (an ISO date)"],
    ["days (as typed)", "days"],
    ["a start date or an amount the reader did not name", "a start or amount"],
  ],
  whenSwaps: [
    [
      "a month end or 29 February, what overflow reject changes,",
      "29 February, overflow reject,",
    ],
    [
      "or names an addDateIn or diffDateAsDurationIn function for one of these",
      "or names one of their functions",
    ],
    [
      "a Bikram Sambat sum, a Nanakshahi sum, month end or one month after a date,",
      "a Bikram Sambat or Nanakshahi sum,",
    ],
  ],
  calls: calendarCalls(
    [
      "formatDate",
      "addDate",
      "convertDateToXCalendar",
      "subtractDate",
      "diffDateAsDuration",
      "addDateInXCalendar",
      "subtractDateInXCalendar",
      "diffDateAsDurationInXCalendar",
    ],
    ["formatDateInXCalendar"],
  ),
  input: showCalendricalBenchInput,
  example: { start: "2100-03-14", op: "add", years: "1", overflow: "reject" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCalendricalLib, signal);
    const state = readArgs(args);
    const facts = benchFacts(lib, state);
    const result =
      facts.kind === "done"
        ? {
            kind: facts.kind,
            rows: facts.rows.map(({ yearForNote, ...row }) =>
              row.row === "iso"
                ? row
                : { ...row, ...publishedStatus(row.row, yearForNote) },
            ),
          }
        : { kind: facts.kind };
    return {
      input: { ...args, ...state },
      result: jsonSafe(result),
      notes: [],
      link: encodeWidgetPermalink("calendrical-bench", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
