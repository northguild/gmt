/**
 * WebMCP tool for `/tools/one-festival-three-dates/`: one month and day in an ISO year under the
 * three Zoroastrian calendars, read by the same `festivalFacts` the page's redraw calls. It
 * reports every calendar and prefers none.
 */
import { showOneFestivalThreeDatesInput } from "../../dox-tool-schemas";
import { loadZoroastrianLib } from "../../zoroastrian-lib";
import {
  festivalFacts,
  permalinkOf,
  readArgs,
} from "../../one-festival-three-dates";
import { refusedSentence } from "../../calendrical-text";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "one-festival-three-dates",
  name: "find_zoroastrian_festival_dates",
  title: "One Festival, Three Dates",
  doxTool: "showOneFestivalThreeDates",
  returns:
    "rows (the ISO dates and the weekday under the Shahenshahi, Kadmi and Fasli calendars; a calendar may have none or two in the year) and line (how far apart they are); null when the library cannot read the day and year",
  calls: [
    "convertDateToZoroastrianCalendar",
    "buildDateFromZoroastrianCalendarYear",
    "diffDate",
    "formatDate",
    "parseYearFromCalendarDate",
  ],
  input: showOneFestivalThreeDatesInput,
  example: { festival: "navroz", year: 2026 },
  async run(args, signal) {
    const lib = await loadLibFor(loadZoroastrianLib, signal);
    const state = readArgs(args);
    const { kind, rows, line, projection } = festivalFacts(lib, state);
    return {
      input: { ...args, ...permalinkOf(state) },
      result: jsonSafe(kind === "read" ? { rows, line } : null),
      notes:
        kind === "read"
          ? [projection].filter(Boolean)
          : [line || refusedSentence("day and year")],
      link: encodeWidgetPermalink(
        "one-festival-three-dates",
        permalinkOf(state),
      ),
    };
  },
});

export default toModelContextTool(def);
