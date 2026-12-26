/**
 * WebMCP tool for `/tools/bangla-rule-split/`: one ISO day under all three rules, read by the
 * same `splitFacts` the page's redraw calls. It reports every rule and prefers none.
 */
import { showBanglaRuleSplitInput } from "../../dox-tool-schemas";
import { loadBanglaLib } from "../../bangla-lib";
import { permalinkOf, readArgs, splitFacts } from "../../bangla-rule-split";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { readersDate } from "../../year-input";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "bangla-rule-split",
  name: "read_bangla_date_under_each_rule",
  title: "Bangla Rule Split",
  doxTool: "showBanglaRuleSplit",
  returns:
    "rows (the Bangla date under each of the 1988, 1994 and 2019 rules) and answers (how many different dates they give); null when the text is no ISO date the library reads",
  calls: ["convertDateToBanglaCalendar", "getToday"],
  input: showBanglaRuleSplitInput,
  example: { date: "2019-10-16" },
  async run(args, signal) {
    const lib = await loadLibFor(loadBanglaLib, signal);
    const state = readArgs(args, readersDate());
    const { reading } = splitFacts(lib, state.date);
    return {
      input: { ...args, ...state },
      result: jsonSafe(reading),
      notes:
        reading === null
          ? ["The library gives no Bangla date for this text."]
          : [],
      link: encodeWidgetPermalink("bangla-rule-split", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
