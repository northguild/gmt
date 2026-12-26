/**
 * WebMCP tool for `/tools/announced-month-start/`: whether an announced first day is taken and
 * which months then move, read by the same `announcedFacts` the page draws from. Its `calls` are
 * the lines the page's calls frame prints.
 */
import { announcedFacts } from "../../announced-month-start";
import { permalinkOf, readArgs } from "../../announced-month-start-state";
import { printCalls } from "../../calendrical-text";
import { loadCrescentLib } from "../../crescent-lib";
import { showAnnouncedMonthStartInput } from "../../dox-tool-schemas";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "announced-month-start",
  name: "read_announced_month_start",
  title: "Announced Month Start",
  doxTool: "showAnnouncedMonthStart",
  returns:
    "computed (the computed first day, or empty), announced (the announced day as typed), accepted (true when the library takes it), reason (why it does not, or empty), months (from the month before, each with month code, year, computed and announced start and length in days), agreesAgainFrom (year and month code, or null) and calls (every call made)",
  calls: [
    "buildDateFromIslamicCrescentCalendarYear",
    "diffDate",
    "addDate",
    "isValidDate",
  ],
  input: showAnnouncedMonthStartInput,
  example: { preset: "one-day-early" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCrescentLib, signal);
    const state = readArgs(args);
    const facts = announcedFacts(lib, state);
    signal.throwIfAborted();
    const { verdict } = facts;
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        computed: facts.computed?.start ?? "",
        announced: state.announced,
        accepted: facts.announced !== null,
        reason: verdict.status === "refused" ? verdict.reason : "",
        months: facts.months.map((month) => ({
          month: month.code,
          year: month.year,
          computed: month.computed,
          announced: month.announced,
        })),
        agreesAgainFrom: facts.agreesFrom,
        calls: printCalls(facts.calls).split("\n"),
      }),
      notes: [],
      link: encodeWidgetPermalink("announced-month-start", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
