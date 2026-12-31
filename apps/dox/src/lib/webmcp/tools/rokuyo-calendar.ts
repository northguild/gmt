/**
 * WebMCP tool for `/tools/rokuyo-calendar/`: one day's lunar date and rokuyō under all three
 * resolutions, read from the same `rokuyoMonth` the page's redraw calls.
 */
import { showRokuyoCalendarInput } from "../../dox-tool-schemas";
import { loadJapaneseLib } from "../../japanese-lib";
import {
  callLines,
  linkOf,
  readArgs,
  rokuyoMonth,
} from "../../rokuyo-calendar";
import { readersDate } from "../../year-input";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";
import { NO_CALENDAR_DATE } from "~/lib/calendrical-text";

export const def = definePageTool({
  page: "rokuyo-calendar",
  name: "read_rokuyo_calendar",
  title: "Rokuyō Calendar",
  doxTool: "showRokuyoCalendar",
  returns: `date (the ISO date read), kind (read, outside for a real date with ${NO_CALENDAR_DATE}, or refused), readings (for each resolution of the 2033 leap-month question its lunar year, month code, day and rokuyo), sameRokuyo (true where all give one name) and calls (the calls made). A name is a traditional calendar note: report it only`,
  calls: [
    "getDaysInMonth",
    "addDate",
    "parseDayOfWeekFromDate",
    "formatDate",
    "convertDateToJapaneseLunisolarCalendar",
    "convertDateToRokuyo",
    "getToday",
    "isValidDate",
    "parseDayFromCalendarDate",
  ],
  input: showRokuyoCalendarInput,
  example: { date: "2017-02-27" },
  async run(args, signal) {
    const lib = await loadLibFor(loadJapaneseLib, signal);
    const today = readersDate();
    const state = readArgs(args, today);
    const month = rokuyoMonth(lib, state.date);
    const reading = month?.days.find((d) => d.iso === state.date)?.reading;
    const read = reading?.kind === "read" ? reading : null;
    return {
      input: { ...args, date: state.date },
      result: jsonSafe({
        date: state.date,
        kind: reading?.kind ?? "refused",
        readings: (read?.rows ?? []).map((row) => ({
          resolution: row.resolution,
          year: row.date.year,
          monthCode: row.date.monthCode,
          day: row.date.day,
          rokuyo: row.rokuyo,
        })),
        sameRokuyo: read === null ? null : read.day.kind === "one",
        calls: reading === undefined ? [] : callLines(month, reading),
      }),
      notes: [],
      link: linkOf(state, today),
    };
  },
});

export default toModelContextTool(def);
