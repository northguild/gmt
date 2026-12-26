/**
 * WebMCP tool for `/tools/galungan-across-the-years/`: every date on which a day of the Pawukon
 * falls in eight ISO years, read by the same `holyDayYears` the page's redraw calls. Its `calls`
 * are the lines the page's calls frame prints when it opens, for the first year.
 */
import { WEEKDAYS, WUKU } from "~/data/pawukon-names";
import { showGalunganAcrossTheYearsInput } from "../../dox-tool-schemas";
import {
  callText,
  holyDayYears,
  permalinkOf,
  readArgs,
  twoDateYears,
} from "../../galungan-across-the-years";
import { loadPawukonLib } from "../../pawukon-lib";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { readersDate, readersYear } from "../../year-input";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "galungan-across-the-years",
  name: "list_pawukon_day_by_year",
  title: "Galungan Across the Years",
  doxTool: "showGalunganAcrossTheYears",
  returns:
    "position (wuku and dayOfWeek with their names; Galungan is wuku 11, dayOfWeek 3), next (the first date from today), yearsWithTwo, years (each ISO year with its dates) and calls",
  calls: [
    "isValidDate",
    "buildDateFromBalinesePawukonOnOrBefore",
    "buildDateFromBalinesePawukonOnOrAfter",
    "isAfterDate",
    "addDate",
    "diffDate",
    "getToday",
  ],
  input: showGalunganAcrossTheYearsInput,
  example: { preset: "galungan-2025" },
  async run(args, signal) {
    const lib = await loadLibFor(loadPawukonLib, signal);
    const state = readArgs(args, String(readersYear()));
    const facts = holyDayYears(lib, state, readersDate());
    const refused = facts.firstYear === null;
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        position: {
          wuku: state.wuku,
          wukuName: WUKU.nameOf(state.wuku),
          dayOfWeek: state.dayOfWeek,
          dayName: WEEKDAYS.nameOf(state.dayOfWeek),
        },
        next: facts.next,
        yearsWithTwo: refused ? "" : twoDateYears(facts),
        years: refused
          ? []
          : facts.years.map(({ year, status, dates }) => ({
              year,
              status,
              dates: dates.map((d) => d.date),
            })),
        calls: callText(facts, facts.years[0]!).split("\n"),
      }),
      notes: refused ? ["The first year is not a whole number."] : [],
      link: encodeWidgetPermalink(
        "galungan-across-the-years",
        permalinkOf(state),
      ),
    };
  },
});

export default toModelContextTool(def);
