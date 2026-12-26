/**
 * WebMCP tool for `/tools/calendar-lag-ruler/`: how many days the Julian and Revised Julian
 * calendars sit from ISO on 1 January of a year, and the ISO days their lag steps on inside that
 * year, read the way the page reads it, from the same `yearFacts` the page's redraw calls. The
 * window scan and the printed calls are not part of it.
 */
import { loadCalendricalLib } from "../../calendrical-lib";
import {
  LAG_PRESETS,
  permalinkOf,
  readArgs,
  readingText,
  stepDayText,
  yearFacts,
} from "../../calendar-lag-ruler";
import { showCalendarLagRulerInput } from "../../dox-tool-schemas";
import { yearNumber } from "../../year-input";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

if (LAG_PRESETS[0] === undefined) {
  throw new Error("calendar-lag-ruler: no presets");
}

export const def = definePageTool({
  page: "calendar-lag-ruler",
  name: "read_calendar_lag",
  title: "Calendar Lag Ruler",
  doxTool: "showCalendarLagRuler",
  returns:
    "year (the year read, or null for text the library refuses) and calendars (one per calendar: its lag on 1 January as a reading such as 13 days after ISO or no date, and the ISO days its lag steps on inside the year, each with the reading before and after)",
  calls: [
    "diffDate",
    "buildDateFromJulianCalendarYear",
    "buildDateFromRevisedJulianCalendarYear",
    "parseYearFromDate",
    "parseMonthCodeFromCalendarDate",
    "parseDayFromDate",
    "addDate",
    "formatDate",
    "getToday",
  ],
  input: showCalendarLagRulerInput,
  example: { preset: "year-2100" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCalendricalLib, signal);
    const state = readArgs(args);
    const typed = yearNumber(state.year);
    const facts = Number.isInteger(typed) ? yearFacts(lib, typed) : null;
    const calendars =
      facts === null
        ? []
        : facts.rows.map((row) => ({
            calendar: row.id,
            jan1: readingText(row.jan1),
            steps: row.stepsInYear.map((step) => ({
              iso: step.iso,
              reads: stepDayText(lib, step.iso),
              before: readingText(step.before),
              after: readingText(step.after),
            })),
          }));
    return {
      input: { ...args, ...state },
      result: jsonSafe({ year: facts?.year ?? null, calendars }),
      notes: [],
      link: encodeWidgetPermalink("calendar-lag-ruler", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
