/**
 * The library a Bangla calendar tool calls: the five functions of the module beside the shared
 * day functions of `loadDayLib`.
 */
import { loadDayLib, type DayLib } from "./day-lib";
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";

type BanglaModule = typeof import("@northguild/gmt/calendrical/bangla");

const BANGLA_NAMES = [
  "addDateInBanglaCalendar",
  "diffDateAsDurationInBanglaCalendar",
  "subtractDateInBanglaCalendar",
  "buildDateFromBanglaCalendarYear",
  "convertDateToBanglaCalendar",
] as const;
type BanglaName = (typeof BANGLA_NAMES)[number];

export interface BanglaLib extends DayLib {
  bangla: Pick<BanglaModule, BanglaName>;
}

export async function loadBanglaLib(): Promise<BanglaLib> {
  return loadDayLib(async () => ({
    bangla: pickTyped<BanglaModule, BanglaName>(
      await GMT_MODULES["calendrical/bangla"](),
      BANGLA_NAMES,
    ),
  }));
}
