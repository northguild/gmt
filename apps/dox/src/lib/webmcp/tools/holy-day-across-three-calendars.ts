/**
 * WebMCP tool for `/tools/holy-day-across-three-calendars/`: one holy day of a year in the Khmer,
 * Lao and Thai calendars, from the same `holyDayFacts` the page's redraw calls. Its `calls` are
 * the lines the page's calls frames print.
 */
import {
  HOLY_DAY_NOTE,
  LUNAR_CALENDAR_CALLS,
} from "../../../data/southeast-asian-lunar";
import { loadCalendricalLib } from "../../calendrical-lib";
import { printCalls } from "../../calendrical-text";
import { showHolyDayAcrossThreeCalendarsInput } from "../../dox-tool-schemas";
import {
  holyDayFacts,
  sentenceOf,
} from "../../holy-day-across-three-calendars";
import {
  permalinkOf,
  readArgs,
} from "../../holy-day-across-three-calendars-state";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "holy-day-across-three-calendars",
  name: "compare_lunar_holy_days",
  title: "Holy Day Across Three Calendars",
  doxTool: "showHolyDayAcrossThreeCalendars",
  returns:
    "refused (the year or day is no number), sentence (who shares a date and the days between), daysApart (null under two dates), and countries (Cambodia, Laos, Thailand), each with date (ISO, empty if none), weekday, monthCode and calls",
  calls: [...LUNAR_CALENDAR_CALLS, "diffDate", "getToday"],
  rules: ["Send monthCode and dayOfMonth only with day other"],
  input: showHolyDayAcrossThreeCalendarsInput,
  example: { preset: "visakha-2026" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCalendricalLib, signal);
    const state = readArgs(args);
    const facts = holyDayFacts(lib, state);
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        refused: facts.kind !== "ready",
        sentence: facts.kind === "ready" ? sentenceOf(facts) : "",
        daysApart: facts.kind === "ready" ? facts.spread : null,
        countries:
          facts.kind === "ready"
            ? facts.countries.map((c) => ({
                country: c.country,
                date: c.iso,
                weekday: c.weekday,
                monthCode: c.monthCode,
                calls: printCalls(c.calls).split("\n"),
              }))
            : [],
      }),
      notes: [HOLY_DAY_NOTE],
      link: encodeWidgetPermalink(
        "holy-day-across-three-calendars",
        permalinkOf(state),
      ),
    };
  },
});

export default toModelContextTool(def);
