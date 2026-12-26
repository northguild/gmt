/**
 * What the WebMCP tool of an anniversary page does on each call: it reads the eight years with
 * the facts the page's redraw computes, notes a refused year or day and links the page.
 * A tool binds its calendar's loader, facts and result.
 */
import type {
  AnniversaryArgs,
  AnniversaryState,
  YearsFacts,
} from "../anniversary-dates";
import type { DayLib } from "../day-lib";
import { encodeWidgetPermalink, type WidgetKind } from "../widget-permalink";
import { jsonSafe } from "./json-safe";
import { loadLibFor } from "./load-lib";

export function anniversaryRun<L extends DayLib>(tool: {
  page: WidgetKind;
  load: () => Promise<L>;
  readArgs(args: AnniversaryArgs): AnniversaryState;
  facts(lib: L, state: AnniversaryState): YearsFacts | null;
  permalinkOf(state: AnniversaryState): Record<string, string>;
  result(facts: YearsFacts): Record<string, unknown>;
}) {
  return async (args: AnniversaryArgs, signal: AbortSignal) => {
    const lib = await loadLibFor(tool.load, signal);
    const state = tool.readArgs(args);
    const facts = tool.facts(lib, state);
    return {
      input: { ...args, ...state },
      result: jsonSafe(facts && tool.result(facts)),
      notes:
        facts === null ? ["The year or the day is not a whole number."] : [],
      link: encodeWidgetPermalink(tool.page, tool.permalinkOf(state)),
    };
  };
}
