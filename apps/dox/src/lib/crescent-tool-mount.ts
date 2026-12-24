/**
 * The mount of a tool that reads crescent visibility: `calendarToolMount` with the crescent
 * library's loader.
 */
import { calendarToolMount } from "./calendar-tool-mount";
import { loadCrescentLib, type CrescentLib } from "./crescent-lib";
import type { MountFn } from "./widget-mount";

export function crescentToolMount<Args, State>(
  o: Omit<
    Parameters<typeof calendarToolMount<Args, State, CrescentLib>>[0],
    "load"
  >,
): MountFn<Args> {
  return calendarToolMount({ ...o, load: loadCrescentLib });
}
