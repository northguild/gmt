/**
 * WebMCP tool for `/tools/printed-bangla-date-check/`: a printed Bangla date read by the same
 * `printedFacts` the page's redraw calls. It reports every rule and prefers none.
 */
import { showPrintedBanglaDateCheckInput } from "../../dox-tool-schemas";
import { loadBanglaLib } from "../../bangla-lib";
import { RULES } from "../../bangla-reader";
import {
  permalinkOf,
  printedFacts,
  readArgs,
} from "../../printed-bangla-date-check";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "printed-bangla-date-check",
  name: "check_printed_bangla_date",
  title: "Printed Bangla Date Check",
  doxTool: "showPrintedBanglaDateCheck",
  returns:
    'isoDates (the ISO date under each of the 1988, 1994 and 2019 rules, "" where a rule has no such day) and matching (the rules that give the ISO date printed beside it; null when none was given or nothing could be compared)',
  calls: [
    "buildDateFromBanglaCalendarYear",
    "convertDateToBanglaCalendar",
    "addDate",
    "diffDate",
    "formatDate",
    "isBeforeDate",
  ],
  input: showPrintedBanglaDateCheckInput,
  example: { year: 1430, monthCode: "M11", day: 30, date: "2024-03-14" },
  async run(args, signal) {
    const lib = await loadLibFor(loadBanglaLib, signal);
    const state = readArgs(args);
    const { isos, answer } = printedFacts(lib, state);
    const notes =
      answer.kind === "refused-text"
        ? ["The year or the day is not a whole number."]
        : answer.kind === "no-day"
          ? ["No rule has this Bangla date."]
          : answer.kind === "refused-date"
            ? ["The library gives no Bangla date for the ISO text."]
            : [];
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        isoDates: Object.fromEntries(RULES.map((rule, i) => [rule, isos[i]!])),
        matching: answer.kind === "pair" ? answer.rules : null,
      }),
      notes,
      link: encodeWidgetPermalink(
        "printed-bangla-date-check",
        permalinkOf(state),
      ),
    };
  },
});

export default toModelContextTool(def);
