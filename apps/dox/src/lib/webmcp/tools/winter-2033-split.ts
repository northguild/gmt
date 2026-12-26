/**
 * WebMCP tool for `/tools/winter-2033-split/`: one ISO date or lunar date of the Japanese
 * lunisolar calendar under all three resolutions, from the same `winterFacts` the page's redraw
 * calls. No resolution is preferred.
 */
import { showWinter2033SplitInput } from "../../dox-tool-schemas";
import { loadJapaneseLib } from "../../japanese-lib";
import { RESOLUTIONS } from "../../japanese-reader";
import { literal } from "../../literal";
import {
  permalinkOf,
  readArgs,
  winterFacts,
  type WinterFacts,
} from "../../winter-2033-split";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

/** One row per resolution: the call made and its answer, `null` where there is none. */
function rowsOf(facts: WinterFacts) {
  return RESOLUTIONS.map((resolution, i) => {
    if (facts.mode === "lunar") {
      const row =
        facts.reading.kind === "read" ? facts.reading.rows[i]! : undefined;
      return {
        resolution,
        call: row?.call ?? null,
        value: row?.date ? { date: row.date, weekday: row.weekday } : null,
      };
    }
    const { reading } = facts;
    if (reading.kind !== "read") {
      return { resolution, call: null, value: null };
    }
    const { date, rokuyo } = reading.rows[i]!;
    const args = `${literal(reading.iso)}, ${literal(resolution)}`;
    return {
      resolution,
      call: `convertDateToJapaneseLunisolarCalendar(${args})`,
      value: {
        year: date.year,
        monthCode: date.monthCode,
        day: date.day,
        rokuyo,
      },
    };
  });
}

export const def = definePageTool({
  page: "winter-2033-split",
  name: "read_winter_2033_split",
  title: "Winter 2033 Split",
  doxTool: "showWinter2033Split",
  returns:
    "rows (one per resolution of the 2033 leap month: resolution, call, and value, which is year, monthCode, day and rokuyo for a date, or date and weekday for a lunar date, or null where there is none) and agree (true when all three have the same value). Report all three rows; no resolution is preferred",
  calls: [
    "convertDateToJapaneseLunisolarCalendar",
    "convertDateToRokuyo",
    "buildDateFromJapaneseLunisolarCalendarYear",
    "formatDate",
    "isValidDate",
  ],
  input: showWinter2033SplitInput,
  example: { preset: "three-codes" },
  async run(args, signal) {
    const lib = await loadLibFor(loadJapaneseLib, signal);
    const state = readArgs(args);
    const rows = rowsOf(winterFacts(lib, state));
    const values = rows.map((row) => JSON.stringify(row.value));
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        rows,
        agree: values[0] !== "null" && new Set(values).size === 1,
      }),
      notes: [],
      link: encodeWidgetPermalink("winter-2033-split", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
