/**
 * WebMCP tool for `/tools/india-and-nepal-day-by-day/`: one day in the Hindu lunisolar calendar and in
 * Nepal Sambat, read by the same `dayOf` and `monthOf` the page's redraw calls.
 */
import { showIndiaAndNepalDayByDayInput } from "../../dox-tool-schemas";
import {
  dayOf,
  indiaNepalResult,
  monthOf,
  permalinkOf,
  readArgs,
} from "../../india-and-nepal-day-by-day";
import { loadIndiaNepalLib } from "../../india-and-nepal-day-by-day-lib";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "india-and-nepal-day-by-day",
  name: "compare_india_nepal_lunar_days",
  title: "India and Nepal, Day by Day",
  doxTool: "showIndiaAndNepalDayByDay",
  returns:
    "kind (ok, outside or refused); for a day both read: india and nepal (year, month code, half, day, repeated, day of year, year fields), differs, prediction, reason where a year has no length, the Nepal Sambat month's differingDays, with calls",
  calls: [
    "convertDateToHinduLunisolarCalendar",
    "buildDateFromHinduLunisolarCalendarYear",
    "convertDateToNepalSambatCalendar",
    "buildDateFromNepalSambatCalendarYear",
    "addDateInNepalSambatCalendar",
    "parseDayFromDate",
    "isAfterDate",
    "isBeforeDate",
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
  input: showIndiaAndNepalDayByDayInput,
  example: { date: "2025-12-20" },
  async run(args, signal) {
    const lib = await loadLibFor(loadIndiaNepalLib, signal);
    const state = readArgs(args);
    const known = new Map();
    const facts = dayOf(lib, state.date, known);
    const month = facts.kind === "ok" ? monthOf(lib, state.date, known) : null;
    const notes =
      facts.kind === "refused"
        ? ["The library gives no date for this text."]
        : facts.kind === "outside"
          ? ["Nepal Sambat has no date here. Say which dates the tool reads."]
          : facts.prediction
            ? ["The Nepal day is a prediction. Say so in the answer."]
            : [];
    return {
      input: { ...args, ...state },
      result: jsonSafe(indiaNepalResult(facts, month)),
      notes,
      link: encodeWidgetPermalink(
        "india-and-nepal-day-by-day",
        permalinkOf(state),
      ),
    };
  },
});

export default toModelContextTool(def);
