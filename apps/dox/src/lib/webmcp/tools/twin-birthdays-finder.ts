/**
 * WebMCP tool for `/tools/twin-birthdays-finder/`: the Birth of the Báb and the Birth of
 * Baháʼuʼlláh for one Badíʿ year, and a work calendar checked on the day before, both days and the
 * day after, read the way the page reads them, from the same `readingOf` the page's redraw calls.
 * Its `calls` are the lines the page's calls frame prints.
 */
import { publishedStatus } from "../../calendrical-published";
import { showTwinBirthdaysFinderInput } from "../../dox-tool-schemas";
import {
  TWIN_PRESETS,
  permalinkOf,
  readArgs,
} from "../../twin-birthdays-finder";
import {
  badiYearOfIso,
  callsOf,
  loadTwinLib,
  readingOf,
} from "../../twin-birthdays-finder-read";
import { BAHAI_RANGE } from "../../../data/calendar-ranges";
import { outsideSentence, refusedSentence } from "../../calendrical-text";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

if (TWIN_PRESETS[0] === undefined) {
  throw new Error("twin-birthdays-finder: no presets");
}

export const def = definePageTool({
  page: "twin-birthdays-finder",
  name: "find_twin_birthdays",
  title: "Twin Birthdays Finder",
  doxTool: "showTwinBirthdaysFinder",
  returns:
    "year (null when refused), days (the two holy days: name, ISO date, month code, day, ISO weekday number), closed (the day before, both days and the day after: role, ISO date, weekday number, closed or not, and why: open, holiday, weekend or both), status published or computed, and calls (every call made, in order)",
  calls: [
    "birthOfTheBab",
    "birthOfBahaullah",
    "parseYearFromDate",
    "parseDayOfWeekFromDate",
    "diffDate",
    "convertDateToBahaiCalendar",
    "formatDate",
    "subtractDate",
    "addDate",
    "buildBusinessCalendar",
    "isBusinessDay",
  ],
  input: showTwinBirthdaysFinderInput,
  example: { preset: "year-183" },
  async run(args, signal) {
    const lib = await loadLibFor(loadTwinLib, signal);
    const { isoYear, ...rest } = args;
    const named = isoYear !== undefined && isoYear !== "";
    const iso = named ? badiYearOfIso(lib, Number(isoYear)) : null;
    const state = readArgs(iso === null ? rest : { ...rest, year: iso.year });
    const reading = readingOf(lib, new Map(), state);
    const calls = [...(iso === null ? [] : [iso.call]), ...callsOf(reading)];
    const result =
      reading.kind !== "ok"
        ? { year: null, calls }
        : {
            year: reading.lane.year,
            days: reading.lane.days.map((d, i) => ({
              name: d.name,
              iso: d.iso,
              monthCode: reading.placed[i]!.monthCode,
              day: reading.placed[i]!.day,
              weekday: d.weekday,
            })),
            closed: (reading.closure.days ?? []).map((d) => ({
              role: d.role,
              iso: d.iso,
              weekday: d.weekday,
              closed: d.closed,
              reason: d.reason,
            })),
            ...publishedStatus("bahai", reading.lane.year),
            calls,
          };
    return {
      input: { ...args, ...state },
      result: jsonSafe(result),
      notes:
        reading.kind === "outside"
          ? [outsideSentence(BAHAI_RANGE.first, BAHAI_RANGE.last)]
          : reading.kind === "refused"
            ? [refusedSentence("year")]
            : [],
      link: encodeWidgetPermalink("twin-birthdays-finder", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
