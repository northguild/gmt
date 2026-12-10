/**
 * WebMCP tool for `/tools/calendar-converter/`: a date in another calendar, read the way the page
 * reads it, from the same `buildModel` the page's redraw calls. The printed calls are not part
 * of it.
 */
import { loadCalendarLib } from "../../calendar-lib";
import {
  buildModel,
  CONVERTER_PRESETS,
  permalinkOf,
  readArgs,
} from "../../calendar-converter";
import { showCalendarConverterInput } from "../../dox-tool-schemas";
import { nativeTemporal } from "../../native-temporal";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

const first = CONVERTER_PRESETS[0];
if (first === undefined) throw new Error("calendar-converter: no presets");

const noNativeNote =
  "This browser has no built-in Temporal, so the browser's fields are not read.";

export const def = definePageTool({
  page: "calendar-converter",
  name: "convert_date_to_calendar",
  title: "Calendar Converter",
  doxTool: "showCalendarConverter",
  returns:
    "written (the RFC 9557 string, null when refused), fields (year, monthCode, day, era and eraYear, null when refused), text (the date in the locale and its month part), back (the date rebuilt from the year and from the era, each with whether it equals the written one) and browser (this browser's Temporal fields and whether each matches GMT's)",
  calls: [
    "convertDateToCalendar",
    "isValidCalendarDate",
    "parseYearFromCalendarDate",
    "parseMonthCodeFromCalendarDate",
    "parseDayFromCalendarDate",
    "parseEraFromCalendarDate",
    "parseEraYearFromCalendarDate",
    "formatDate",
    "formatDateToParts",
    "buildCalendarDateFromYear",
    "buildCalendarDateFromEra",
  ],
  input: showCalendarConverterInput,
  example: { date: "2024-07-10", calendar: "chinese" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCalendarLib, signal);
    const state = readArgs(args);
    const native = nativeTemporal();
    const model = buildModel(lib, native, state);
    const notes: string[] = [];
    if (native === null) notes.push(noNativeNote);
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        written: model.written,
        fields: model.fields,
        text: { long: model.long, month: model.month },
        back: model.back,
        browser: model.native,
      }),
      notes,
      link: encodeWidgetPermalink("calendar-converter", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
