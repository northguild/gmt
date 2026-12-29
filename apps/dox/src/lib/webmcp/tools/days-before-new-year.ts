/**
 * WebMCP tool for `/tools/days-before-new-year/`: the Gatha days and the new year of the three
 * Zoroastrian calendars in an ISO year, read by the same `daysFacts` the page's redraw calls. It
 * reports every calendar and prefers none.
 */
import { showDaysBeforeNewYearInput } from "../../dox-tool-schemas";
import { loadZoroastrianLib } from "../../zoroastrian-lib";
import { daysFacts, permalinkOf, readArgs } from "../../days-before-new-year";
import { refusedSentence } from "../../calendrical-text";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "days-before-new-year",
  name: "list_days_before_zoroastrian_new_year",
  title: "The Days Before New Year",
  doxTool: "showDaysBeforeNewYear",
  returns:
    "rows (under the Shahenshahi, Kadmi and Fasli calendars: the Gatha days with their ISO dates and weekdays, and the new year; a calendar may have no date) and line (which calendar has a sixth day); null when the library cannot read the year",
  calls: [
    "convertDateToZoroastrianCalendar",
    "buildDateFromZoroastrianCalendarYear",
    "addDate",
    "formatDate",
    "parseYearFromCalendarDate",
  ],
  input: showDaysBeforeNewYearInput,
  example: { year: 2024 },
  async run(args, signal) {
    const lib = await loadLibFor(loadZoroastrianLib, signal);
    const state = readArgs(args);
    const { kind, rows, line, projection } = daysFacts(lib, state);
    const read = rows.map(({ variant, newYear, gatha }) => ({
      variant,
      newYear,
      gatha,
    }));
    return {
      input: { ...args, ...permalinkOf(state) },
      result: jsonSafe(kind === "read" ? { rows: read, line } : null),
      notes:
        kind === "read"
          ? [projection].filter(Boolean)
          : [line || refusedSentence("year")],
      link: encodeWidgetPermalink("days-before-new-year", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
