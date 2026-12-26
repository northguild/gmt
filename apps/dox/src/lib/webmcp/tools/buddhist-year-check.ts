/**
 * WebMCP tool for `/tools/buddhist-year-check/`: the Buddhist year number of one day in the Khmer,
 * Lao and Thai calendars and in the software calendar `buddhist`, from the same
 * `buddhistYearFacts` and year read the page's redraw calls.
 */
import {
  HOLY_DAY_NOTE,
  LUNAR_CALENDAR_CALLS,
} from "../../../data/southeast-asian-lunar";
import {
  buddhistYearFacts,
  buddhistYearRuns,
  loadBuddhistLib,
  nextChange,
  sentenceOf,
} from "../../buddhist-year-check";
import { permalinkOf, readArgs } from "../../buddhist-year-check-state";
import { printCalls } from "../../calendrical-text";
import { showBuddhistYearCheckInput } from "../../dox-tool-schemas";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { createSlicer } from "../../yield-to-main";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "buddhist-year-check",
  name: "compare_buddhist_year_numbers",
  title: "Buddhist Year Check",
  doxTool: "showBuddhistYearCheck",
  returns:
    "refused (the date is no ISO date), date, countries (country, calendar, buddhistYear, lunar year; null when the calendar has no date), software (the number of the calendar id buddhist), sentence, nextChange (date and whose number changes) and calls",
  calls: [
    ...LUNAR_CALENDAR_CALLS,
    "convertDateToCalendar",
    "parseYearFromCalendarDate",
    "addDate",
    "diffDate",
    "getToday",
    "isValidDate",
    "parseDayFromDate",
    "parseYearFromDate",
    "subtractDate",
  ],
  rules: ["Say the country beside each year number"],
  input: showBuddhistYearCheckInput,
  example: { date: "2026-01-15" },
  async run(args, signal) {
    const lib = await loadLibFor(loadBuddhistLib, signal);
    const state = readArgs(args);
    const facts = buddhistYearFacts(lib, state.date);
    const runs =
      facts.kind === "ready"
        ? await buddhistYearRuns(
            lib,
            Number(lib.plain.parseYearFromDate(facts.date)),
            createSlicer(),
            signal,
          )
        : null;
    signal.throwIfAborted();
    const ready = facts.kind === "ready" ? facts : null;
    const next =
      ready !== null && runs !== null
        ? nextChange(lib, runs, ready.date)
        : null;
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        refused: ready === null,
        date: ready?.date ?? "",
        countries: (ready?.calendars ?? []).map((c) => ({
          country: c.country,
          calendar: c.calendar,
          buddhistYear: c.buddhistYear,
          lunarYear: c.year,
        })),
        software: ready?.software ?? null,
        sentence: ready === null ? "" : sentenceOf(ready),
        nextChange:
          next === undefined || next === null
            ? null
            : { date: next.iso, numbers: next.names },
        calls: (ready?.calendars ?? []).flatMap((c) =>
          printCalls(c.calls).split("\n"),
        ),
      }),
      notes: [HOLY_DAY_NOTE],
      link: encodeWidgetPermalink("buddhist-year-check", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
