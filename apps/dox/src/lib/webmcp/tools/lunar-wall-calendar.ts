/**
 * WebMCP tool for `/tools/lunar-wall-calendar/`: one month with the Vietnamese and the Chinese
 * lunar date of every day, read the way the page reads it, from the same `wallMonth` the page's
 * redraw calls. The printed calls are not part of it.
 */
import { COMPARED } from "../../../data/lunar-pair";
import { showLunarWallCalendarInput } from "../../dox-tool-schemas";
import { loadLunarLib } from "../../lunar-lib";
import {
  linkOf,
  readArgs,
  wallMonth,
  type LunarFields,
} from "../../lunar-wall-calendar";
import { readersDate } from "../../year-input";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

const fieldsOf = (f: LunarFields | null) =>
  f === null ? null : { year: f.year, monthCode: f.monthCode, day: f.day };

export const def = definePageTool({
  page: "lunar-wall-calendar",
  name: "read_lunar_month",
  title: "Lunar Wall Calendar",
  doxTool: "showLunarWallCalendar",
  returns:
    "month (the month's name, or null for a date the library refuses), selected (the ISO date chosen), days (every day of the month: its ISO date and, for each calendar, its lunar year, month code and day, or null where the library gives none), differing (the ISO dates on which the two calendars read the day differently) and note (a calendar's line where it has no rule or date for the year)",
  calls: [
    "getDaysInMonth",
    "addDate",
    "parseDayOfWeekFromDate",
    "convertDateToCalendar",
    "formatDate",
    "convertDateToVietnameseCalendar",
    "getToday",
    "isValidDate",
    "parseDayFromCalendarDate",
    "parseMonthCodeFromCalendarDate",
    "parseYearFromCalendarDate",
  ],
  input: showLunarWallCalendarInput,
  example: { date: "2030-02-02" },
  async run(args, signal) {
    const lib = await loadLibFor(loadLunarLib, signal);
    const today = readersDate();
    const state = readArgs(args, today);
    const month = wallMonth(lib, COMPARED, state.date);
    return {
      input: { ...args, date: state.date },
      result: jsonSafe({
        month: month?.title ?? null,
        selected: month?.selected.iso ?? null,
        days: (month?.days ?? []).map((d) => ({
          date: d.iso,
          vietnamese: fieldsOf(d.lunar[0] ?? null),
          chinese: fieldsOf(d.lunar[1] ?? null),
        })),
        differing: (month?.days ?? [])
          .filter((d) => d.differs)
          .map((d) => d.iso),
        note: month?.note ?? null,
      }),
      notes: [],
      link: linkOf(state, today),
    };
  },
});

export default toModelContextTool(def);
