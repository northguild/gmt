/**
 * The library When Each Solar Month Begins calls: two functions of the Hindu solar module and two
 * of the Bikram Sambat module, beside the shared day functions of `loadDayLib`.
 */
import { loadDayLib, type DayLib } from "./day-lib";
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";

type HinduModule = typeof import("@northguild/gmt/calendrical/hindu-solar");
type BikramModule = typeof import("@northguild/gmt/calendrical/bikram-sambat");

const HINDU_NAMES = [
  "convertDateToHinduSolarCalendar",
  "buildDateFromHinduSolarCalendarYear",
] as const;
const BIKRAM_NAMES = [
  "convertDateToBikramSambatCalendar",
  "buildDateFromBikramSambatCalendarYear",
] as const;

export interface SolarStartsLib extends DayLib {
  hindu: Pick<HinduModule, (typeof HINDU_NAMES)[number]>;
  bikram: Pick<BikramModule, (typeof BIKRAM_NAMES)[number]>;
}

export async function loadSolarStartsLib(): Promise<SolarStartsLib> {
  return loadDayLib(async () => {
    const [hindu, bikram] = await Promise.all([
      GMT_MODULES["calendrical/hindu-solar"](),
      GMT_MODULES["calendrical/bikram-sambat"](),
    ]);
    return {
      hindu: pickTyped<HinduModule, (typeof HINDU_NAMES)[number]>(
        hindu,
        HINDU_NAMES,
      ),
      bikram: pickTyped<BikramModule, (typeof BIKRAM_NAMES)[number]>(
        bikram,
        BIKRAM_NAMES,
      ),
    };
  });
}
