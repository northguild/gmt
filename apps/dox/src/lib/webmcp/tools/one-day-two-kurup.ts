/**
 * WebMCP tool for `/tools/one-day-two-kurup/`: one ISO day under the two counts of the Javanese
 * calendar, read by the same `dayOf` the page's redraw calls. It reports both and prefers neither.
 */
import { KURUP_NAMES } from "~/data/javanese-names";
import { showOneDayTwoKurupInput } from "../../dox-tool-schemas";
import { loadJavaneseLib } from "../../javanese-lib";
import { KURUPS } from "../../javanese-reader";
import { dayOf, permalinkOf, readArgs } from "../../one-day-two-kurup";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { readersDate } from "../../year-input";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "one-day-two-kurup",
  name: "compare_javanese_counts",
  title: "One Day, Two Kurup",
  doxTool: "showOneDayTwoKurup",
  returns:
    "kind (ok, or refused text), weton (the day of the week, 1 for Monday, and the market day, 1 to 5) and counts (the Javanese date in asapon and in aboge, null where a count has none), weton and counts being null for refused text; calls (the library calls made, one a line, with what each returned)",
  calls: [
    "convertDateToJavaneseCalendar",
    "convertDateToJavaneseWeton",
    "getToday",
  ],
  input: showOneDayTwoKurupInput,
  example: { date: "2026-06-17" },
  async run(args, signal) {
    const lib = await loadLibFor(loadJavaneseLib, signal);
    const state = readArgs(args, readersDate());
    const facts = dayOf(lib, state.date);
    const read = facts.kind === "ok";
    return {
      input: { ...args, ...state },
      result: jsonSafe({
        kind: facts.kind,
        weton: read ? facts.weton : null,
        counts: read
          ? KURUPS.map((kurup, k) => ({ kurup, date: facts.dates[k] }))
          : null,
        calls: facts.calls.split("\n"),
      }),
      notes: read
        ? KURUPS.flatMap((kurup, k) =>
            facts.reasons[k]
              ? `No date in ${KURUP_NAMES[kurup]}. ${facts.reasons[k]}`
              : [],
          )
        : ["The library gives no date for this text."],
      link: encodeWidgetPermalink("one-day-two-kurup", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
