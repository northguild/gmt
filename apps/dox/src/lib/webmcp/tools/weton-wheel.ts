/**
 * WebMCP tool for `/tools/weton-wheel/`: the weton of a birth date or of a chosen pair, the dates
 * with it on both sides of a search date and the returns to come, read by the same `wetonWheel`
 * the page's redraw calls. Its `calls` are the lines the page's calls frame prints for the dates
 * it was given.
 */
import { showWetonWheelInput } from "../../dox-tool-schemas";
import { loadJavaneseLib } from "../../javanese-lib";
import { wetonText } from "../../javanese-reader";
import {
  callText,
  permalinkOf,
  pickedCalls,
  readArgs,
  roundOf,
  wetonWheel,
  type WetonFacts,
  type Side,
} from "../../weton-wheel";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { readersDate } from "../../year-input";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

const dateOf = (side: Side): string | null =>
  side.kind === "date" ? side.date : null;

function notesOf({ status, fromStatus }: WetonFacts): string[] {
  return [
    "Sunset is not worked out: set afterSunset for a birth after it.",
    ...(status === "refused" ? ["The library gives no weton for this."] : []),
    ...(status === "blank" ? ["No birth date was given."] : []),
    ...(fromStatus === "refused"
      ? ["The date to search from is not one the library reads."]
      : []),
  ];
}

export const def = definePageTool({
  page: "weton-wheel",
  name: "find_weton_dates",
  title: "Weton Wheel",
  doxTool: "showWetonWheel",
  returns:
    "weton (weekday 1 to 7 from Monday and pasaran 1 to 5, or null), text (its names), dateRead (the date a birth was read as), from, onOrBefore and onOrAfter (ISO, or null), returns (the next eight dates with the days since the one before) and calls",
  calls: [
    "isValidDate",
    "addDate",
    "isAfterDate",
    "diffDate",
    "formatDate",
    "getToday",
    "convertDateToJavaneseWeton",
    "buildDateFromJavaneseWetonOnOrAfter",
    "buildDateFromJavaneseWetonOnOrBefore",
  ],
  input: showWetonWheelInput,
  example: { preset: "friday-legi-1945" },
  async run(args, signal) {
    const lib = await loadLibFor(loadJavaneseLib, signal);
    const today = readersDate();
    const state = readArgs(args);
    const facts = wetonWheel(lib, state, today);
    const { weton } = facts;
    /* The page opens on the search date, so its calls end with that day's round. */
    const round =
      weton === null || facts.from === ""
        ? null
        : roundOf(lib, weton, facts.from);
    return {
      input: { ...args, ...permalinkOf(state) },
      result: jsonSafe({
        weton,
        text: weton === null ? "" : wetonText(weton),
        dateRead: facts.dateRead,
        from: facts.from,
        onOrBefore: dateOf(facts.before),
        onOrAfter: dateOf(facts.after),
        returns: facts.returns,
        calls: callText([
          ...facts.calls,
          ...pickedCalls(lib, round, facts.from),
        ]).split("\n"),
      }),
      notes: notesOf(facts),
      link: encodeWidgetPermalink("weton-wheel", permalinkOf(state)),
    };
  },
});

export default toModelContextTool(def);
