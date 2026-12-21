/**
 * The library the lunar tools call: the plain calendar functions (`calendar-lib.ts`) and the
 * calendrical adapters (`calendrical-lib.ts`), loaded together. It repeats no list of function
 * names; each half keeps its own. A failed import stays a `WidgetLoadError`.
 *
 * A heavy module: only mounts and page tools import it.
 */
import { loadCalendarLib, type CalendarLib } from "./calendar-lib";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";

export interface LunarLib {
  calendar: CalendarLib;
  calendrical: CalendricalLib;
}

export async function loadLunarLib(): Promise<LunarLib> {
  const [calendar, calendrical] = await Promise.all([
    loadCalendarLib(),
    loadCalendricalLib(),
  ]);
  return { calendar, calendrical };
}
