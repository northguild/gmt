/**
 * WebMCP tool for `/tools/one-day-three-month-names/`: one ISO day in three reckonings of the
 * Hindu lunisolar calendar, read by the same `namesOf` the page's redraw calls. It reports every
 * reckoning and prefers none.
 */
import { showOneDayThreeMonthNamesInput } from "../../dox-tool-schemas";
import { loadHinduLunisolarLib } from "../../hindu-lunisolar-lib";
import {
  namesOf,
  permalinkOf,
  readArgs,
} from "../../one-day-three-month-names";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { readersDate } from "../../year-input";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "one-day-three-month-names",
  name: "read_date_in_three_month_counts",
  title: "One Day, Three Month Names",
  doxTool: "showOneDayThreeMonthNames",
  returns:
    "kind (ok, outside the supported years, or refused text), readings (the day in three ways of counting months and years) and builds (each reading written back to an ISO date), readings and builds being null unless kind is ok; calls (the library calls made, one a line, with what each returned)",
  calls: [
    "convertDateToHinduLunisolarCalendar",
    "buildDateFromHinduLunisolarCalendarYear",
    "getToday",
  ],
  input: showOneDayThreeMonthNamesInput,
  example: { date: "2026-07-01" },
  async run(args, signal) {
    const lib = await loadLibFor(loadHinduLunisolarLib, signal);
    const state = readArgs(args, readersDate());
    const names = namesOf(lib, state.date);
    const read = names.kind === "ok";
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        kind: names.kind,
        readings: read ? names.readings : null,
        builds: read ? names.builds : null,
        calls: names.calls,
      }),
      notes:
        names.kind === "refused"
          ? ["The library gives no date for this text."]
          : names.kind === "outside"
            ? ["This date is outside the years these calendars are read in."]
            : [],
      link: encodeWidgetPermalink(
        "one-day-three-month-names",
        permalinkOf(state),
      ),
    };
  },
});

export default toModelContextTool(def);
