/**
 * WebMCP tool for `/tools/lunar-calendars-compared/`: the Vietnamese and the Chinese lunar
 * calendars for one ISO year, read the way the page reads it, from the same `comparedYear` the
 * page's redraw calls. The strip of other years and the printed calls are not part of it.
 */
import { COMPARED } from "../../../data/lunar-pair";
import { showLunarCalendarsComparedInput } from "../../dox-tool-schemas";
import {
  chosenYear,
  comparedYear,
  linkOf,
  readArgs,
} from "../../lunar-calendars-compared";
import { loadLunarLib } from "../../lunar-lib";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "lunar-calendars-compared",
  name: "compare_lunar_calendars",
  title: "Lunar Calendars Compared",
  doxTool: "showLunarCalendarsCompared",
  returns:
    "year (the year read, or null for text the library refuses), calendars (one per calendar: its New Year as an ISO date and a weekday, and its leap month codes), daysApart (the second New Year minus the first, in days), differs (the stretches of days the two read differently, each with its first and last ISO date and what differs) and note (a calendar's line where it has no rule or date for the year)",
  calls: [
    "convertDateToCalendar",
    "addDate",
    "diffDate",
    "formatDate",
    "addDateInVietnameseCalendar",
    "buildCalendarDateFromYear",
    "buildDateFromVietnameseCalendarYear",
    "convertDateToVietnameseCalendar",
    "getToday",
    "parseMonthCodeFromCalendarDate",
    "parseYearFromCalendarDate",
  ],
  input: showLunarCalendarsComparedInput,
  example: { year: 1985 },
  async run(args, signal) {
    const lib = await loadLibFor(loadLunarLib, signal);
    const state = readArgs(args);
    const year = chosenYear(state.year);
    const model = year === null ? null : comparedYear(lib, COMPARED, year);
    return {
      input: { ...args, year },
      result: jsonSafe({
        year,
        calendars: (model?.calendars ?? []).map((c) => ({
          calendar: c.id,
          newYear: c.newYear,
          weekday: c.weekday,
          leap: c.leap,
        })),
        daysApart: model?.daysApart ?? null,
        differs: model?.stretches ?? [],
        note: model?.note ?? null,
      }),
      notes: [],
      link: linkOf(state),
    };
  },
});

export default toModelContextTool(def);
