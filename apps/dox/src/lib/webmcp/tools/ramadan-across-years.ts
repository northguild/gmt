/**
 * WebMCP tool for `/tools/ramadan-across-years/`: `M09` of eight years by one rule, read by the
 * same `ramadanYears` the page draws from. Its `calls` are the lines the page's calls frame prints
 * for the open year.
 */
import { printCalls } from "../../calendrical-text";
import { loadCrescentLib } from "../../crescent-lib";
import { showRamadanAcrossYearsInput } from "../../dox-tool-schemas";
import { MONTH, ramadanYears } from "../../ramadan-across-years";
import {
  filled,
  inputOf,
  permalinkOf,
  readArgs,
} from "../../ramadan-across-years-state";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "ramadan-across-years",
  name: "read_ramadan_across_years",
  title: "Ramadan Across Years",
  doxTool: "showRamadanAcrossYears",
  returns:
    "years (eight, each with year, first and last day of M09 as ISO dates or empty, days, nextMonth for the first day of M10, and daysEarlier than the year before or null), twoInOneIsoYear (isoYear, first and second, or null) and calls (the calls behind the open year, the first unless year names another)",
  calls: [
    "buildDateFromIslamicCrescentCalendarYear",
    "diffDate",
    "addDate",
    "convertDateToIslamicCrescentCalendar",
    "formatDate",
    "getToday",
    "startOfDate",
    "subtractDate",
  ],
  input: showRamadanAcrossYearsInput,
  example: { preset: "from-1447" },
  async run(args, signal) {
    const lib = await loadLibFor(loadCrescentLib, signal);
    const state = filled(lib, readArgs(args));
    const facts = await ramadanYears(lib, inputOf(state), signal);
    signal.throwIfAborted();
    const years = facts!.years;
    /* The calls the page prints: those of the open year's page. */
    const open = years.find((y) => String(y.year) === state.year) ?? years[0];
    const calls = [...(open?.calls ?? []), ...facts!.problemCalls];
    return {
      input: {
        ...args,
        firstYear: state.firstYear,
        ...state.criterion,
        month: MONTH,
      },
      result: jsonSafe({
        years: years.map(
          ({ year, first, last, days, nextMonth, daysEarlier }) => ({
            year,
            first,
            last,
            days,
            nextMonth,
            daysEarlier,
          }),
        ),
        twoInOneIsoYear: facts!.twice,
        calls: calls.length === 0 ? [] : printCalls(calls).split("\n"),
      }),
      notes: [],
      link: encodeWidgetPermalink("ramadan-across-years", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
