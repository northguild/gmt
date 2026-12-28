/**
 * WebMCP tool for `/tools/eight-year-windu/`: the eight years of the windu a Javanese year stands
 * in, read by the same `winduFacts` the page's redraw calls. It reports both counts and prefers
 * neither.
 */
import { showEightYearWinduInput } from "../../dox-tool-schemas";
import {
  callsOf,
  permalinkOf,
  readArgs,
  readYear,
  winduFacts,
} from "../../eight-year-windu";
import { loadJavaneseLib } from "../../javanese-lib";
import { readersJavaneseYear } from "../../javanese-reader";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { readersDate } from "../../year-input";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "eight-year-windu",
  name: "read_javanese_windu",
  title: "The Eight-Year Windu",
  doxTool: "showEightYearWindu",
  returns:
    "year and place (the year's place in its windu, 1 to 8; null where neither count has a date) and years (each year of the windu with, under asapon and aboge, the ISO date of 1 Sura, its weton and the days in the year, null where the count has no date); calls (the library calls behind that year, one a line)",
  calls: [
    "buildDateFromJavaneseCalendarYear",
    "convertDateToJavaneseCalendar",
    "convertDateToJavaneseWeton",
    "getToday",
  ],
  input: showEightYearWinduInput,
  example: { year: 1960 },
  async run(args, signal) {
    const lib = await loadLibFor(loadJavaneseLib, signal);
    const state = readArgs(args);
    const own = readersJavaneseYear(lib, readersDate());
    const year = state.year ?? (own === null ? "" : String(own));
    const facts = winduFacts(year, (at) => readYear(lib, at));
    return {
      input: { ...args, ...state, year },
      result: jsonSafe({
        year: facts.year,
        place: facts.place,
        years: facts.years.map((reading) => ({
          year: reading.year,
          counts: reading.counts.map(({ kurup, iso, weton, date }) => ({
            kurup,
            firstDay: iso === "" ? null : iso,
            weton,
            days: date?.daysInYear ?? null,
          })),
        })),
        calls: callsOf(facts, state.kurup).split("\n"),
      }),
      notes:
        facts.place === null
          ? ["The library gives no date for this year."]
          : [],
      link: encodeWidgetPermalink(
        "eight-year-windu",
        permalinkOf({ ...state, year }),
      ),
    };
  },
});

export default toModelContextTool(def);
