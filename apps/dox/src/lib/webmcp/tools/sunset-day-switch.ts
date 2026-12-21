/**
 * WebMCP tool for `/tools/sunset-day-switch/`: which Badíʿ day a local moment is in, given the
 * sunset time of that day, read the way the page reads it, from the same `sunsetFacts` the page's
 * redraw calls. Its `calls` are the lines the page's calls frame prints. The tool never supplies a
 * sunset time: without one the answer is `awaiting`.
 */
import { publishedStatus } from "../../calendrical-published";
import { showSunsetDaySwitchInput } from "../../dox-tool-schemas";
import { SUNSET_PRESETS, permalinkOf, readArgs } from "../../sunset-day-switch";
import {
  callsOf,
  loadSunsetLib,
  sunsetFacts,
} from "../../sunset-day-switch-read";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

if (SUNSET_PRESETS[0] === undefined) {
  throw new Error("sunset-day-switch: no presets");
}

export const def = definePageTool({
  page: "sunset-day-switch",
  name: "read_bahai_day_at_sunset",
  title: "Sunset Day Switch",
  doxTool: "showSunsetDaySwitch",
  returns:
    "phase (before, at, after, awaiting, or refused), localDate, localTime and timeZone of the moment, bahai (year, month code, day and day of year of that day; null when the library has no date), endsOn (the ISO date that day ends at sunset on), localDateAlone (the local date read alone), status published or computed, source, and calls (every call made, in order)",
  calls: [
    "parseDateFromZoned",
    "parseTimeFromZoned",
    "parseTimeZoneFromZoned",
    "isValidTime",
    "isBeforeTime",
    "areTimesEqual",
    "addDate",
    "convertDateToBahaiCalendar",
  ],
  input: showSunsetDaySwitchInput,
  example: { preset: "evening" },
  async run(args, signal) {
    const lib = await loadLibFor(loadSunsetLib, signal);
    const state = readArgs(args);
    const facts = sunsetFacts(lib, state);
    const calls = callsOf(facts);
    const dayOf = (
      d: {
        year: number;
        monthCode: string;
        day: number;
        dayOfYear: number;
      } | null,
    ) =>
      d === null
        ? null
        : {
            year: d.year,
            monthCode: d.monthCode,
            day: d.day,
            dayOfYear: d.dayOfYear,
          };
    let result: Record<string, unknown>;
    let notes: string[] = [];
    switch (facts.kind) {
      case "refused":
        result = { phase: "refused", refused: facts.of, calls };
        notes = [
          facts.of === "moment"
            ? "The moment needs a date, a time and a time zone."
            : "The sunset time needs to be a time such as 17:30.",
        ];
        break;
      case "awaiting":
        result = {
          phase: "awaiting",
          localDate: facts.moment.localDate,
          localTime: facts.moment.localTime,
          timeZone: facts.moment.timeZone,
          calls,
        };
        notes = [
          "Ask the reader for the sunset time; the library does not work it out.",
        ];
        break;
      case "read":
        result = {
          phase: facts.phase,
          localDate: facts.moment.localDate,
          localTime: facts.moment.localTime,
          timeZone: facts.moment.timeZone,
          bahai: dayOf(facts.shown),
          endsOn: facts.endsOn,
          localDateAlone: dayOf(facts.local),
          ...publishedStatus("bahai", facts.shown?.year ?? null),
          calls,
        };
        break;
    }
    return {
      input: { ...args, ...state },
      result: jsonSafe(result),
      notes,
      link: encodeWidgetPermalink("sunset-day-switch", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
