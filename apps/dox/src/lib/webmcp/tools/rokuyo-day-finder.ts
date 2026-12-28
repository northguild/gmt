/**
 * WebMCP tool for `/tools/rokuyo-day-finder/`: the days of one ISO year that have a day name,
 * read by the same `rokuyoYear` and `matchesOf` the page's redraw calls. It supplies no name:
 * without one it lists nothing.
 */
import { showRokuyoDayFinderInput } from "../../dox-tool-schemas";
import { loadJapaneseLib } from "../../japanese-lib";
import {
  matchesOf,
  permalinkOf,
  readArgs,
  rokuyoYear,
} from "../../rokuyo-day-finder";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { readersYear } from "../../year-input";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";
import { NO_CALENDAR_DATE } from "~/lib/calendrical-text";

export const def = definePageTool({
  page: "rokuyo-day-finder",
  name: "read_rokuyo_days",
  title: "Rokuyō Day Finder",
  doxTool: "showRokuyoDayFinder",
  returns: `every (the ISO dates all three resolutions give the name) and some (date and resolutions, for a date only some of them give it); both are empty when no name was given or the year has ${NO_CALENDAR_DATE}`,
  calls: [
    "convertDateToRokuyo",
    "parseDayOfWeekFromDate",
    "addDate",
    "getToday",
    "isValidDate",
  ],
  input: showRokuyoDayFinderInput,
  example: { rokuyo: "tomobiki", year: 2033, weekday: 7 },
  async run(args, signal) {
    const lib = await loadLibFor(loadJapaneseLib, signal);
    const state = readArgs(args, readersYear());
    const year = rokuyoYear(lib, state.year);
    const matches = matchesOf(year, state.rokuyo, state.weekday);
    const notes =
      year === null
        ? ["The year is not a whole number."]
        : state.rokuyo === null
          ? ["No day name was given, so nothing is listed."]
          : [];
    return {
      input: { ...args, ...state },
      result: jsonSafe(matches),
      notes,
      link: encodeWidgetPermalink("rokuyo-day-finder", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
