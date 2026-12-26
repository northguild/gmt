/**
 * WebMCP tool for `/tools/four-moon-days-planner/`: the four moon days of every month of one Khmer,
 * Lao or Thai lunar year, from the same `moonDayFacts` the page's redraw calls.
 */
import {
  HOLY_DAY_NOTE,
  LUNAR_CALENDAR_CALLS,
} from "../../../data/southeast-asian-lunar";
import { loadCalendricalLib } from "../../calendrical-lib";
import { printCalls } from "../../calendrical-text";
import { showFourMoonDaysPlannerInput } from "../../dox-tool-schemas";
import { moonDayFacts } from "../../four-moon-days-planner";
import {
  permalinkOf,
  readArgs,
  withYear,
} from "../../four-moon-days-planner-state";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { createSlicer } from "../../yield-to-main";
import { INTEGER, yearNumber } from "../../year-input";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "four-moon-days-planner",
  name: "list_moon_days",
  title: "Four Moon Days Planner",
  doxTool: "showFourMoonDaysPlanner",
  returns:
    "refused (the year is no number), total, monthsInYear, daysInYear, extraMonth (empty if none), days (date, monthCode, dayOfMonth, phase, weekday; empty when the calendar has no date in the year) and calls (those behind the first month)",
  calls: [
    ...LUNAR_CALENDAR_CALLS,
    "addDateInKhmerLunarCalendar",
    "addDateInLaoLunarCalendar",
    "addDateInThaiLunarCalendar",
    "diffDate",
  ],
  rules: ["Send calendar and year, or a preset"],
  input: showFourMoonDaysPlannerInput,
  example: { preset: "thai-2569" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCalendricalLib, signal);
    const state = withYear(lib, readArgs(args));
    const facts = INTEGER.test(state.year)
      ? await moonDayFacts(
          lib,
          { calendar: state.calendar, year: yearNumber(state.year) },
          createSlicer(),
          signal,
        )
      : null;
    signal.throwIfAborted();
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        refused: facts === null,
        total: facts?.total ?? 0,
        monthsInYear: facts?.monthsInYear ?? null,
        daysInYear: facts?.daysInYear ?? null,
        extraMonth: facts?.extraMonth ?? "",
        days: (facts?.months ?? []).flatMap((month) =>
          month.picks.map((pick) => ({
            date: pick.iso,
            monthCode: month.code,
            dayOfMonth: pick.day,
            phase: pick.phase,
            weekday: pick.weekday,
          })),
        ),
        calls:
          facts === null || facts.calls.length === 0
            ? []
            : printCalls(facts.calls).split("\n"),
      }),
      notes: [HOLY_DAY_NOTE],
      link: encodeWidgetPermalink("four-moon-days-planner", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
