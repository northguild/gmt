/**
 * What the WebMCP tool of a printed date check does on each call: it reads the printed date with
 * the facts the page's redraw computes, notes why nothing could be compared and links the page.
 * A tool binds its calendar's loader, facts and result.
 */
import type { DayLib } from "../day-lib";
import type {
  PrintedArgs,
  PrintedFacts,
  PrintedState,
} from "../printed-date-check";
import { encodeWidgetPermalink, type WidgetKind } from "../widget-permalink";
import { jsonSafe } from "./json-safe";
import { loadLibFor } from "./load-lib";

export function printedDateRun<L extends DayLib, V extends string, D>(check: {
  page: WidgetKind;
  load: () => Promise<L>;
  readArgs(args: PrintedArgs): PrintedState;
  facts(lib: L, state: PrintedState): PrintedFacts<V, D>;
  permalinkOf(state: PrintedState): Record<string, string>;
  result(facts: PrintedFacts<V, D>): Record<string, unknown>;
  /** The note for a day the calendar lacks. */
  noDay: string;
  /** The note for an ISO text the library gives no date. */
  refusedDate: string;
}) {
  const notes = {
    "refused-text": "The year or the day is not a whole number.",
    "no-day": check.noDay,
    "refused-date": check.refusedDate,
  };
  return async (args: PrintedArgs, signal: AbortSignal) => {
    const lib = await loadLibFor(check.load, signal);
    const state = check.readArgs(args);
    const facts = check.facts(lib, state);
    const { kind } = facts.answer;
    return {
      input: { ...args, ...state },
      result: jsonSafe(check.result(facts)),
      notes: kind === "pair" || kind === "no-date" ? [] : [notes[kind]],
      link: encodeWidgetPermalink(check.page, check.permalinkOf(state)),
    };
  };
}
