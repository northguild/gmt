/**
 * WebMCP tool for `/tools/same-lunar-day/`: a Tibetan or Mongolian lunar date and the twelve
 * months after it, read the way the page reads them, from the same `sameLunarDay` the page's
 * redraw calls. Its `calls` are the lines the page's calls frame prints.
 */
import { loadCalendricalLib } from "../../calendrical-lib";
import { printCalls } from "../../calendrical-text";
import { showSameLunarDayInput } from "../../dox-tool-schemas";
import { dateOfStep, happenedText, sameLunarDay } from "../../same-lunar-day";
import { inputOf, permalinkOf, readArgs } from "../../same-lunar-day-state";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { readersDate } from "../../year-input";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "same-lunar-day",
  name: "list_same_lunar_day_every_month",
  title: "Same Lunar Day Every Month",
  doxTool: "showSameLunarDay",
  returns:
    "refused (true when the start could not be read), start (date, lunar day number) or null, and for each of thirteen months from the start: step (months added), date (ISO, empty when the month has no date), monthCode, happened (kept, first or second of two, moved from the start's number, or no date) and calls (every call made, in order)",
  calls: [
    "convertDateToTibetanCalendar",
    "addDateInTibetanCalendar",
    "convertDateToMongolianCalendar",
    "addDateInMongolianCalendar",
    "buildDateFromMongolianCalendarYear",
    "buildDateFromTibetanCalendarYear",
    "formatDate",
    "getToday",
  ],
  input: showSameLunarDayInput,
  example: { preset: "tibetan-25-2012" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCalendricalLib, signal);
    const state = readArgs(args);
    const facts = sameLunarDay(lib, inputOf(lib, state, readersDate()));
    const months =
      facts.kind === "ready"
        ? facts.steps.map((step, i) => ({
            step: i,
            date: dateOfStep(step),
            monthCode: "code" in step ? step.code : "",
            happened: happenedText(step, facts.start.day),
            calls: printCalls(facts.calls[i]!).split("\n"),
          }))
        : [];
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        refused: facts.kind !== "ready",
        start:
          facts.kind === "ready"
            ? { date: facts.start.date, day: facts.start.day }
            : null,
        months,
      }),
      notes: [],
      link: encodeWidgetPermalink("same-lunar-day", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
