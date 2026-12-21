/**
 * The `LunarLib` the lunar tests inject: the real plain calendar functions and the real
 * calendrical adapters, loaded by module path so a test never waits on a mount.
 */
import type { LunarLib } from "~/lib/lunar-lib";
import { loadCalendricalLib } from "~/lib/calendrical-lib";
import { calendarLib } from "./calendar-lib";

export const lunarLib: LunarLib = {
  calendar: calendarLib,
  calendrical: await loadCalendricalLib(),
};
