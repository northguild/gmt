/**
 * WebMCP tool for `/tools/lunar-birthday/`: a lunisolar birthday across eight years, read the way
 * the page reads it, from the same `buildModel` the page's redraw calls. The printed calls are
 * not part of it.
 */
import { showLunarBirthdayInput } from "../../dox-tool-schemas";
import { BIRTHDAY_PRESETS, permalinkOf, readArgs } from "../../lunar-birthday";
import { buildModel } from "../../lunar-birthday-model";
import { loadLunarLib } from "../../lunar-lib";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { readersYear } from "../../year-input";
import { ROW_COUNT } from "../../year-rows";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

if (BIRTHDAY_PRESETS[0] === undefined)
  throw new Error("lunar-birthday: no presets");

export const defaultYearNote = (year: string): string =>
  `No year was given, so the current year ${year} was used as the first of the ${ROW_COUNT} years.`;

export const def = definePageTool({
  page: "lunar-birthday",
  name: "read_lunar_birthday",
  title: "Lunar Birthday",
  doxTool: "showLunarBirthday",
  returns:
    "facts (the birth date as written in the calendar, its month code and day, locale text where there is one, and whether it is a leap month) and rows (per year of eight: the exact date, a verdict of kept, month moved, day moved or no date, and the addDate date with constrain, with its month code, and with reject; no date is an answer)",
  argsSwaps: [
    ["a birth date the reader did not name", "a birth date"],
    ["(an ISO date, as given)", "(an ISO date)"],
  ],
  calls: [
    "isValidDate",
    "convertDateToCalendar",
    "parseYearFromCalendarDate",
    "parseMonthCodeFromCalendarDate",
    "parseDayFromCalendarDate",
    "formatDate",
    "buildCalendarDateFromYear",
    "addDate",
    "convertDateToVietnameseCalendar",
    "buildDateFromVietnameseCalendarYear",
    "addDateInVietnameseCalendar",
  ],
  input: showLunarBirthdayInput,
  example: { birth: "2020-06-07", calendar: "chinese", year: 2033 },
  async run(args, signal) {
    const lib = await loadLibFor(loadLunarLib, signal);
    const state = readArgs(args);
    const model = buildModel(lib, state);
    const notes: string[] = model.note === null ? [] : [model.note];
    if (args.year === undefined && args.preset === undefined)
      notes.push(defaultYearNote(String(readersYear())));
    return {
      input: { ...args, ...state },
      result: jsonSafe({ facts: model.facts, rows: model.rows }),
      notes,
      link: encodeWidgetPermalink("lunar-birthday", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
