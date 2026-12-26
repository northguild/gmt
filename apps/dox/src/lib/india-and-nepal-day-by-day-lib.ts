/**
 * The library India and Nepal, Day by Day calls: two functions of the Hindu lunisolar module and
 * three of the Nepal Sambat module, beside the shared day functions of `loadDayLib`.
 */
import { loadDayLib, type DayLib } from "./day-lib";
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";

type HinduModule = typeof import("@northguild/gmt/calendrical/hindu-lunisolar");
type NepalModule = typeof import("@northguild/gmt/calendrical/nepal-sambat");

const HINDU_NAMES = [
  "convertDateToHinduLunisolarCalendar",
  "buildDateFromHinduLunisolarCalendarYear",
] as const;
const NEPAL_NAMES = [
  "convertDateToNepalSambatCalendar",
  "buildDateFromNepalSambatCalendarYear",
  "addDateInNepalSambatCalendar",
] as const;

export interface IndiaNepalLib extends DayLib {
  hindu: Pick<HinduModule, (typeof HINDU_NAMES)[number]>;
  nepal: Pick<NepalModule, (typeof NEPAL_NAMES)[number]>;
}

export async function loadIndiaNepalLib(): Promise<IndiaNepalLib> {
  return loadDayLib(async () => {
    const [hindu, nepal] = await Promise.all([
      GMT_MODULES["calendrical/hindu-lunisolar"](),
      GMT_MODULES["calendrical/nepal-sambat"](),
    ]);
    return {
      hindu: pickTyped<HinduModule, (typeof HINDU_NAMES)[number]>(
        hindu,
        HINDU_NAMES,
      ),
      nepal: pickTyped<NepalModule, (typeof NEPAL_NAMES)[number]>(
        nepal,
        NEPAL_NAMES,
      ),
    };
  });
}
