/**
 * WebMCP tool for `/tools/calendrical-converter/`: a date in the calendars Temporal has no id
 * for, read the way the page reads it, from the same `converterFacts` the page's redraw calls.
 * The printed calls are not part of it.
 */
import { loadCalendricalLib } from "../../calendrical-lib";
import { publishedStatus, yearOfFields } from "../../calendrical-published";
import {
  CALENDRICAL_PRESETS,
  converterFacts,
  permalinkOf,
  readArgs,
} from "../../calendrical-converter";
import { showCalendricalConverterInput } from "../../dox-tool-schemas";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

const first = CALENDRICAL_PRESETS[0];
if (first === undefined) throw new Error("calendrical-converter: no presets");

export const def = definePageTool({
  page: "calendrical-converter",
  name: "convert_date_to_old_calendars",
  title: "Calendrical Converter",
  doxTool: "showCalendricalConverter",
  returns:
    "kind (read, or refused when the library did not accept the date), reference (the ISO date as text in the locale) and calendars (one per calendar: its fields, the date as text, the date built back from the year and from the era, and whether each matches the date; or refused when the calendar has no date for it; Baháʼí adds status)",
  argsSwaps: [["a date the reader did not name", "a date"]],
  calls: [
    "formatDate",
    "convertDateToJulianCalendar",
    "formatDateInJulianCalendar",
    "buildDateFromJulianCalendarYear",
    "buildDateFromJulianCalendarEra",
    "convertDateToRevisedJulianCalendar",
    "formatDateInRevisedJulianCalendar",
    "buildDateFromRevisedJulianCalendarYear",
    "buildDateFromRevisedJulianCalendarEra",
  ],
  input: showCalendricalConverterInput,
  example: { date: "2024-01-07", locale: "en" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCalendricalLib, signal);
    const state = readArgs(args);
    const facts = converterFacts(lib, state);
    const result =
      facts.kind === "read"
        ? {
            kind: facts.kind,
            reference: facts.iso,
            calendars: facts.calendars.map((c) =>
              c.kind === "read"
                ? { ...c, ...publishedStatus(c.id, yearOfFields(c.fields)) }
                : c,
            ),
          }
        : { kind: facts.kind };
    return {
      input: { ...args, ...state },
      result: jsonSafe(result),
      notes: [],
      link: encodeWidgetPermalink("calendrical-converter", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
