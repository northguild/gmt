/**
 * The mount every calendar tool shares (CORE-117). Kept apart from `calendar-lib` because it
 * pulls in the widget elements, which the WebMCP tools (they import `calendar-lib`) must not.
 */
import { defineElements } from "~/widgets/define";
import { loadCalendarLib, type CalendarLib } from "./calendar-lib";
import { onceDestroy, type MountFn } from "./widget-mount";

/** What a calendar tool's wiring hands the mount: the state it reads and the state it takes. */
export interface CalendarToolController<State> {
  readState(): State;
  apply(state: State): void;
}

/**
 * The mount every calendar tool shares: load the library (a failure is loud, never an inert
 * widget), wire the markup, seed it from the arguments, and hand back the state the permalink
 * writes. A tool supplies only what is its own.
 */
export function calendarToolMount<Args, State>(tool: {
  isSeeded(args: Args): boolean;
  readArgs(args: Args): State;
  permalinkOf(state: State): Record<string, unknown>;
  setup(
    root: HTMLElement,
    lib: CalendarLib,
    signal: AbortSignal,
  ): CalendarToolController<State>;
}): MountFn<Args> {
  return async (root, args, signal) => {
    defineElements();
    const lib = await loadCalendarLib();
    if (signal.aborted) return onceDestroy(() => {});
    const controller = tool.setup(root, lib, signal);
    if (tool.isSeeded(args)) controller.apply(tool.readArgs(args));
    return onceDestroy(
      () => {},
      () => tool.permalinkOf(controller.readState()),
    );
  };
}
