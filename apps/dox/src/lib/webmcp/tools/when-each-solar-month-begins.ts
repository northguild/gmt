/**
 * WebMCP tool for `/tools/when-each-solar-month-begins/`: one day in the five solar calendars, read
 * by the same `startsOf` the page's redraw calls.
 */
import { showWhenEachSolarMonthBeginsInput } from "../../dox-tool-schemas";
import { loadSolarStartsLib } from "../../solar-starts-lib";
import {
  permalinkOf,
  readArgs,
  solarResult,
  startsOf,
} from "../../when-each-solar-month-begins";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { readersDate } from "../../year-input";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "when-each-solar-month-begins",
  name: "list_solar_month_starts",
  title: "When Each Solar Month Begins",
  doxTool: "showWhenEachSolarMonthBegins",
  returns:
    "kind (ok, or refused) and, for each of bengali, bikram, malayalam, odia and tamil: reading (the day, or null), start (in that ISO month), starts (in that ISO year) and prediction, with calls",
  calls: [
    "convertDateToHinduSolarCalendar",
    "buildDateFromHinduSolarCalendarYear",
    "convertDateToBikramSambatCalendar",
    "buildDateFromBikramSambatCalendarYear",
    "parseDayFromDate",
    "isAfterDate",
    "addDate",
    "diffDate",
    "isValidDate",
    "getDaysInMonth",
    "parseDayFromCalendarDate",
    "parseDayOfWeekFromDate",
    "parseYearFromCalendarDate",
    "formatDate",
    "getToday",
  ],
  input: showWhenEachSolarMonthBeginsInput,
  example: { date: "2026-04-14" },
  async run(args, signal) {
    const lib = await loadLibFor(loadSolarStartsLib, signal);
    const state = readArgs(args, readersDate());
    const facts = startsOf(lib, state.date);
    const notes =
      facts.kind === "refused"
        ? ["The library gives no date for this text."]
        : facts.lanes.some((lane) => lane.prediction)
          ? ["The Nepal date is a prediction. Say so in the answer."]
          : [];
    return {
      input: { ...args, ...state },
      result: jsonSafe(solarResult(facts)),
      notes,
      link: encodeWidgetPermalink(
        "when-each-solar-month-begins",
        permalinkOf(state),
      ),
    };
  },
});

export default toModelContextTool(def);
