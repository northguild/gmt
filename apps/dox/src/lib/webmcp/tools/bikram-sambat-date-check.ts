/**
 * WebMCP tool for `/tools/bikram-sambat-date-check/`: one date read on either side by the same
 * `bikramFacts` the page's redraw calls, with how sure its year is.
 */
import { showBikramSambatDateCheckInput } from "../../dox-tool-schemas";
import {
  bikramFacts,
  bikramResult,
  permalinkOf,
  readArgs,
} from "../../bikram-sambat-date-check";
import { loadBikramSambatLib } from "../../bikram-sambat-lib";
import { encodeWidgetPermalink } from "../../widget-permalink";
import { jsonSafe } from "../json-safe";
import { loadLibFor } from "../load-lib";
import { definePageTool, toModelContextTool } from "../page-tool";

export const def = definePageTool({
  page: "bikram-sambat-date-check",
  name: "check_bikram_sambat_date",
  title: "Bikram Sambat Date Check",
  doxTool: "showBikramSambatDateCheck",
  returns:
    "kind (ok, no-such-day, outside the supported dates, or refused text), bikramSambat and isoDate (both sides of the date), daysInMonth for a day its month does not have, years and howSure (what the answer rests on), prediction (true for a predicted date), publishedStart (a note for a month whose start follows a published date), untilYears (the years to the second date, with the word earlier where it is before the date), untilNote (why there are none) and calls",
  calls: [
    "convertDateToBikramSambatCalendar",
    "buildDateFromBikramSambatCalendarYear",
    "diffDateAsDurationInBikramSambatCalendar",
    "absDuration",
    "formatDuration",
    "formatDate",
  ],
  input: showBikramSambatDateCheckInput,
  example: { year: 2083, month: "M09", day: 9 },
  async run(args, signal) {
    const lib = await loadLibFor(loadBikramSambatLib, signal);
    const state = readArgs(args);
    const facts = bikramFacts(lib, state);
    const result = bikramResult(facts);
    const notes = result.prediction
      ? ["This date is a prediction. Say so in the answer."]
      : facts.answer.kind === "refused"
        ? ["The library gives no date for this text."]
        : [];
    return {
      input: { ...args, ...state },
      result: jsonSafe({ ...result, calls: facts.calls }),
      notes,
      link: encodeWidgetPermalink(
        "bikram-sambat-date-check",
        permalinkOf(state),
      ),
    };
  },
});

export default toModelContextTool(def);
