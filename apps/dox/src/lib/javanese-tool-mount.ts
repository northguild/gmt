import { calendarToolMount } from "./calendar-tool-mount";
import type { CalendarToolController } from "./calendar-tool-mount";
import { loadJavaneseLib, type JavaneseLib } from "./javanese-lib";
import type { MountFn } from "./widget-mount";

/**
 * `calendarToolMount` for a tool that reads the Javanese calendar: the library is bound here, and
 * `setup` is handed the reader's day, read once as the widget mounts.
 */
export function javaneseToolMount<Args, State>(
  today: () => string,
  tool: {
    widget: string;
    isSeeded(args: Args): boolean;
    readArgs(args: Args): State;
    permalinkOf(state: State): Record<string, unknown>;
    setup(
      root: HTMLElement,
      lib: JavaneseLib,
      signal: AbortSignal,
      today: string,
    ): CalendarToolController<State>;
  },
): MountFn<Args> {
  return calendarToolMount({
    ...tool,
    load: loadJavaneseLib,
    setup: (root: HTMLElement, lib: JavaneseLib, signal: AbortSignal) =>
      tool.setup(root, lib, signal, today()),
  });
}
