/**
 * WebMCP tool for `/tools/losar-and-tsagaan-sar/`: the two New Years of each year of a span and
 * the days between them, read by the same facts the chart is drawn from. Its `calls` are the
 * lines the calls frame prints for the chosen year.
 */
import { PAIR } from "../../../data/losar-and-tsagaan-sar-presets";
import { loadCalendricalLib } from "../../calendrical-lib";
import { showLosarAndTsagaanSarInput } from "../../dox-tool-schemas";
import {
  chosenFacts,
  scanWindow,
  WINDOW,
  windowFacts,
  type YearPair,
} from "../../losar-and-tsagaan-sar";
import { permalinkOf, readArgs } from "../../losar-and-tsagaan-sar-state";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { integerText, yearNumber } from "../../year-input";
import { createSlicer } from "../../yield-to-main";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

/** One year as the tool returns it: `null` where a calendar has no date in it. */
function yearOut(p: YearPair) {
  const both = p.kind === "both" ? p : null;
  return {
    year: p.year,
    losar: p.a,
    tsagaanSar: p.b,
    daysApart: both === null ? null : Math.abs(both.apart),
    first:
      both === null || both.apart === 0
        ? null
        : both.apart > 0
          ? "Losar"
          : "Tsagaan Sar",
  };
}

interface Result {
  years: ReturnType<typeof yearOut>[] | null;
  chosen: ReturnType<typeof yearOut> | null;
  calls: readonly string[];
}

/** The last year asked for, or why the span cannot be read. */
function lastYear(from: number, to: string | undefined): number | string {
  if (to === undefined) return from + WINDOW - 1;
  const last = Number(integerText(to) ?? Number.NaN);
  return last >= from && last < from + WINDOW
    ? last
    : `to must be a whole year from ${from} to ${from + WINDOW - 1}.`;
}

export const def = definePageTool({
  page: "losar-and-tsagaan-sar",
  name: "compare_losar_and_tsagaan_sar",
  title: "Losar and Tsagaan Sar",
  doxTool: "showLosarAndTsagaanSar",
  returns:
    "years (null when the text is no year or the span cannot be read; else for each year from from to to: year, losar and tsagaanSar as ISO dates or null where a calendar has no date, daysApart, and first, naming the earlier New Year or null), chosen (the same for the chosen year) and calls (every call made for the chosen year, in order)",
  calls: [
    "buildDateFromTibetanCalendarYear",
    "convertDateToTibetanCalendar",
    "buildDateFromMongolianCalendarYear",
    "convertDateToMongolianCalendar",
    "diffDate",
    "addDate",
    "subtractDate",
  ],
  input: showLosarAndTsagaanSarInput,
  example: { from: "2020", to: "2029" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCalendricalLib, signal);
    const state = readArgs(args, PAIR);
    const from = yearNumber(state.from);
    const last = Number.isNaN(from)
      ? "The text is no year."
      : lastYear(from, args.to);
    const link = encodeWidgetPermalink(
      "losar-and-tsagaan-sar",
      permalinkOf(state, PAIR),
    );
    const input = { ...args, ...state };
    if (typeof last === "string") {
      return {
        input,
        result: { years: null, chosen: null, calls: [] } as Result,
        notes: [last],
        link,
      };
    }
    const known = new Map();
    await scanWindow(lib, PAIR, from, known, createSlicer(), signal);
    if (signal.aborted) throw signal.reason;
    const chosen = chosenFacts(lib, PAIR, state.year, known, new Map());
    const result: Result = {
      years: windowFacts(lib, PAIR, from, known)
        .years.slice(0, last - from + 1)
        .map(yearOut),
      chosen: yearOut(chosen.pair),
      calls: chosen.calls,
    };
    return { input, result: jsonSafe(result), notes: [], link };
  },
});

export default toModelContextTool(def);
