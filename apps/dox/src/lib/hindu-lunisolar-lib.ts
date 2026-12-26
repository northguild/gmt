/**
 * The library a Hindu lunisolar tool calls: three functions of the module beside the shared day
 * functions of `loadDayLib`.
 */
import { loadDayLib, type DayLib } from "./day-lib";
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";

type HinduModule = typeof import("@northguild/gmt/calendrical/hindu-lunisolar");

const HINDU_NAMES = [
  "convertDateToHinduLunisolarCalendar",
  "buildDateFromHinduLunisolarCalendarYear",
  "addDateInHinduLunisolarCalendar",
] as const;
type HinduName = (typeof HINDU_NAMES)[number];

export interface HinduLunisolarLib extends DayLib {
  hindu: Pick<HinduModule, HinduName>;
}

export async function loadHinduLunisolarLib(): Promise<HinduLunisolarLib> {
  return loadDayLib(async () => ({
    hindu: pickTyped<HinduModule, HinduName>(
      await GMT_MODULES["calendrical/hindu-lunisolar"](),
      HINDU_NAMES,
    ),
  }));
}
