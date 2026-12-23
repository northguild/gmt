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
    "facts (the birth date as written, month code, day, leap or not) and rows (eight years: exact date, verdict, and the addDate answers with constrain and reject)",
  argsSwaps: [
    ["a birth date the reader did not name", "a birth date"],
    // The input schema lists the calendars.
    [" (chinese, dangi, vietnamese, burmese, tibetan or mongolian)", ""],
  ],
  whenSwaps: [
    [" (Chinese, Korean, Vietnamese, Burmese, Tibetan or Mongolian)", ""],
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
    "convertDateToBurmeseCalendar",
    "buildDateFromBurmeseCalendarYear",
    "addDateInBurmeseCalendar",
    "convertDateToTibetanCalendar",
    "buildDateFromTibetanCalendarYear",
    "addDateInTibetanCalendar",
    "convertDateToMongolianCalendar",
    "buildDateFromMongolianCalendarYear",
    "addDateInMongolianCalendar",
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
