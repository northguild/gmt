/**
 * WebMCP tool for `/tools/nineteen-day-year/`: one Baháʼí year as rows of month codes, the extra
 * days and the two holy days placed in it, and the chosen day, read the way the page reads them,
 * from the same `readingOf` the page's redraw calls. Its `calls` are the lines the page's calls frame prints.
 */
import { loadBahaiLib } from "../../bahai-lib";
import { publishedStatus } from "../../calendrical-published";
import { showNineteenDayYearInput } from "../../dox-tool-schemas";
import { YEAR_PRESETS, permalinkOf, readArgs } from "../../nineteen-day-year";
import { callsOf, readingOf, yearReader } from "../../nineteen-day-year-read";
import { BAHAI_RANGE } from "../../../data/calendar-ranges";
import { outsideSentence } from "../../calendrical-text";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

if (YEAR_PRESETS[0] === undefined) {
  throw new Error("nineteen-day-year: no presets");
}

export const def = definePageTool({
  page: "nineteen-day-year",
  name: "read_bahai_year",
  title: "Nineteen-Day Year",
  doxTool: "showNineteenDayYear",
  returns:
    "year (null when the year or the day is refused), first (the ISO date of its first day), days (the year's length), rows (one per month code: code, first ISO date, days), holyDays (the two holy days: name, ISO date, month code, day) and chosen (the day: its day of the year, ISO date, month code, day, the ISO date its sunset start falls on and its locale text), status published or computed, and calls (every call made, in order, as printed beside the tool)",
  calls: [
    "buildDateFromBahaiCalendarYear",
    "convertDateToBahaiCalendar",
    "birthOfTheBab",
    "birthOfBahaullah",
    "addDate",
    "subtractDate",
    "formatDate",
  ],
  input: showNineteenDayYearInput,
  example: { preset: "year-183" },
  async run(args, signal) {
    const lib = await loadLibFor(loadBahaiLib, signal);
    const state = readArgs(args);
    const reading = readingOf(lib, yearReader(lib), state);
    const result =
      reading.kind !== "ok"
        ? { year: null, calls: callsOf(reading) }
        : {
            year: reading.facts.year,
            first: reading.facts.first,
            days: reading.facts.days,
            rows: reading.facts.rows,
            holyDays: reading.facts.holy.map((h) => ({
              name: h.word,
              iso: h.iso,
              monthCode: reading.facts.rows[h.row]?.code ?? "",
              day: h.day,
            })),
            chosen: {
              dayOfYear: reading.day.dayOfYear,
              iso: reading.day.iso,
              monthCode: reading.day.code,
              day: reading.day.day,
              sunsetStartsOn: reading.day.eve,
              text: reading.day.text,
            },
            ...publishedStatus("bahai", reading.facts.year),
            calls: callsOf(reading),
          };
    return {
      input: { ...args, ...state },
      result: jsonSafe(result),
      notes:
        reading.kind === "outside"
          ? [outsideSentence(BAHAI_RANGE.first, BAHAI_RANGE.last)]
          : reading.kind === "refused" && reading.of === "day"
            ? ["The day is not a whole number inside the year."]
            : [],
      link: encodeWidgetPermalink("nineteen-day-year", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
