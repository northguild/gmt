/**
 * WebMCP tool for `/tools/skipped-and-repeated-days/`: the day numbers a lunar month leaves out or
 * prints twice, read the way the page reads them, from the same `dayFacts` the page's redraw
 * calls. Its `calls` are the lines the page's calls frame prints.
 */
import { loadCalendricalLib } from "../../calendrical-lib";
import { showSkippedAndRepeatedDaysInput } from "../../dox-tool-schemas";
import { dayFacts } from "../../skipped-and-repeated-days";
import {
  SKIP_PRESETS,
  permalinkOf,
  readArgs,
} from "../../skipped-and-repeated-days-state";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

if (SKIP_PRESETS[0] === undefined) {
  throw new Error("skipped-and-repeated-days: no presets");
}

export const def = definePageTool({
  page: "skipped-and-repeated-days",
  name: "find_skipped_and_repeated_lunar_days",
  title: "Skipped and Repeated Days",
  doxTool: "showSkippedAndRepeatedDays",
  returns:
    'status (ok, outside for a year the calendar does not reach, or refused for text it refuses), and when ok: year, month (the code read), monthStart, days (civil days), skipped (numbers that name no date), twice (each number with its first and second date), date, number, count and which (once, first or second) for the chosen civil day, and calls (each with its result, "" for a left out number)',
  calls: [
    "buildDateFromTibetanCalendarYear",
    "convertDateToTibetanCalendar",
    "buildDateFromMongolianCalendarYear",
    "convertDateToMongolianCalendar",
  ],
  input: showSkippedAndRepeatedDaysInput,
  example: { preset: "tibetan-2025-m09" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCalendricalLib, signal);
    const state = readArgs(args);
    const facts = dayFacts(lib, state);
    const month = facts.kind === "ok" ? facts.month : null;
    const result = {
      status: facts.kind,
      ...(facts.kind === "ok"
        ? {
            year: facts.month.year,
            month: facts.month.code,
            monthStart: facts.month.first,
            days: facts.month.days,
            skipped: facts.month.numbers
              .filter((n) => n.kind === "skipped")
              .map((n) => n.number),
            twice: facts.month.numbers.flatMap((n) =>
              n.kind === "twice"
                ? [{ number: n.number, first: n.first, second: n.second }]
                : [],
            ),
            date: facts.date,
            number: facts.number,
            count: facts.count,
            which: facts.place,
            calls: facts.calls,
          }
        : {}),
    };
    const notes =
      month !== null && month.code !== state.month
        ? [`This year has no ${state.month}, so ${month.code} is read.`]
        : [];
    return {
      input: { ...args, ...state },
      result: jsonSafe(result),
      notes,
      link: encodeWidgetPermalink(
        "skipped-and-repeated-days",
        permalinkOf(month === null ? state : { ...state, month: month.code }),
      ),
    };
  },
});

export default toModelContextTool(def);
