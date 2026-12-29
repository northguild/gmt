/**
 * WebMCP tool for `/tools/birthday-by-sunrise/`: the day a birth belongs to under the three
 * Zoroastrian calendars and eight birthdays of it, read by the same `birthdayFacts` the page's
 * redraw calls. It reports every calendar and prefers none.
 */
import {
  birthdayFacts,
  permalinkOf,
  readArgs,
} from "../../birthday-by-sunrise";
import { showBirthdayBySunriseInput } from "../../dox-tool-schemas";
import { refusedSentence } from "../../calendrical-text";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { loadZoroastrianLib } from "../../zoroastrian-lib";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "birthday-by-sunrise",
  name: "find_zoroastrian_birthday",
  title: "Birthday by Sunrise",
  doxTool: "showBirthdayBySunrise",
  returns:
    "day (the ISO date the birth belongs to, the day before for a birth before sunrise), counts (the birthday numbers), rows (under the Shahenshahi, Kadmi and Fasli calendars: the birth date, eight birthdays as ISO dates with weekdays, and the duration to the first; a calendar may have no date) and line; null when the library cannot read the date",
  calls: [
    "subtractDate",
    "convertDateToZoroastrianCalendar",
    "addDateInZoroastrianCalendar",
    "diffDateAsDurationInZoroastrianCalendar",
    "formatDate",
    "parseDayFromDate",
    "parseYearFromCalendarDate",
  ],
  input: showBirthdayBySunriseInput,
  example: { date: "1980-07-16", sunrise: "before", first: 46 },
  async run(args, signal) {
    const lib = await loadLibFor(loadZoroastrianLib, signal);
    const state = readArgs(args);
    const { kind, day, counts, rows, line, birthdayLine, projection } =
      birthdayFacts(lib, state);
    return {
      input: { ...args, ...permalinkOf(state) },
      result: jsonSafe(kind === "read" ? { day, counts, rows, line } : null),
      notes:
        kind === "read"
          ? [birthdayLine, projection].filter(Boolean)
          : [line || refusedSentence("date")],
      link: encodeWidgetPermalink("birthday-by-sunrise", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
