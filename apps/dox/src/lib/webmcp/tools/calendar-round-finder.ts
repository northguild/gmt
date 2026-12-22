/**
 * WebMCP tool for `/tools/calendar-round-finder/`: the latest Tzolkʼin, Haabʼ and Calendar Round on
 * or before a date, and the window of one Calendar Round that ends on it, read the way the page
 * reads them, from the same `finderFacts` the page's redraw calls. Its `calls` are the lines the
 * page's calls frame prints.
 */
import { callsOf, finderFacts, type Lookup } from "../../calendar-round-finder";
import {
  FINDER_PRESETS,
  permalinkOf,
  readArgs,
  settle,
} from "../../calendar-round-finder-state";
import { showCalendarRoundFinderInput } from "../../dox-tool-schemas";
import { loadMayaLib } from "../../maya-lib";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

if (FINDER_PRESETS[0] === undefined) {
  throw new Error("calendar-round-finder: no presets");
}

/** A lookup as the page says it: its date, or why there is none. */
const lookupJson = (l: Lookup) =>
  l.kind === "match"
    ? {
        kind: l.kind,
        iso: l.iso,
        longCount: l.reading.kind === "read" ? l.reading.longCount : null,
      }
    : { kind: l.kind, ...(l.kind === "refused" ? { fields: l.fields } : {}) };

export const def = definePageTool({
  page: "calendar-round-finder",
  name: "find_calendar_round",
  title: "Calendar Round Finder",
  doxTool: "showCalendarRoundFinder",
  returns:
    "kind (read, blank, not-a-number, correlation-refused or date-refused), field (the field a blank or not-a-number names), window (from, to, days, rangeStart), tzolkin, haab and round (each: kind match, before-range, never or refused, and for a match its ISO date and Long Count), matches (the dates of the Tzolkʼin and Haabʼ lanes, latest first) and calls (every call made, in order)",
  calls: [
    "convertDateToMayaLongCount",
    "convertDateToMayaTzolkin",
    "convertDateToMayaHaab",
    "buildDateFromMayaTzolkin",
    "buildDateFromMayaHaab",
    "buildDateFromMayaCalendarRound",
    "diffDate",
    "addDate",
    "subtractDate",
  ],
  input: showCalendarRoundFinderInput,
  example: { preset: "long-count-zero-pair" },
  async run(args, signal) {
    const lib = await loadLibFor(loadMayaLib, signal);
    const state = settle(lib, readArgs(args));
    const facts = finderFacts(lib, state);
    const result =
      facts.kind === "read"
        ? {
            kind: facts.kind,
            window: {
              from: facts.window.from,
              to: facts.window.to,
              days: facts.window.days,
              rangeStart: facts.window.rangeStart,
            },
            tzolkin: lookupJson(facts.tzolkin),
            haab: lookupJson(facts.haab),
            round: lookupJson(facts.round),
            matches: {
              tzolkin: facts.tzolkin.lane.map((m) => m.iso),
              haab: facts.haab.lane.map((m) => m.iso),
            },
            calls: callsOf(facts),
          }
        : facts.kind === "blank" || facts.kind === "not-a-number"
          ? { kind: facts.kind, field: facts.field, calls: [] }
          : { kind: facts.kind, calls: callsOf(facts) };
    return {
      input: { ...args, ...state },
      result: jsonSafe(result),
      notes:
        facts.kind === "read"
          ? []
          : ["The page shows this as a status line, not as dates."],
      link: encodeWidgetPermalink("calendar-round-finder", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
