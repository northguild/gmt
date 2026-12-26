/**
 * The library the Bikram Sambat Date Check calls: three functions of the calendar's module,
 * `absDuration` and `formatDuration`, beside the shared day functions of `loadDayLib`.
 */
import { loadDayLib, type DayLib } from "./day-lib";
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";

type BikramModule = typeof import("@northguild/gmt/calendrical/bikram-sambat");
type DurationCalculate = typeof import("@northguild/gmt/duration/calculate");
type DurationFormat = typeof import("@northguild/gmt/duration/format");

const BIKRAM_NAMES = [
  "convertDateToBikramSambatCalendar",
  "buildDateFromBikramSambatCalendarYear",
  "diffDateAsDurationInBikramSambatCalendar",
] as const;
type BikramName = (typeof BIKRAM_NAMES)[number];

export interface BikramSambatLib extends DayLib {
  bikram: Pick<BikramModule, BikramName>;
  absDuration: DurationCalculate["absDuration"];
  formatDuration: DurationFormat["formatDuration"];
}

export async function loadBikramSambatLib(): Promise<BikramSambatLib> {
  return loadDayLib(async () => {
    const [bikram, calculate, format] = await Promise.all([
      GMT_MODULES["calendrical/bikram-sambat"](),
      GMT_MODULES["duration/calculate"](),
      GMT_MODULES["duration/format"](),
    ]);
    return {
      bikram: pickTyped<BikramModule, BikramName>(bikram, BIKRAM_NAMES),
      ...pickTyped<DurationCalculate, "absDuration">(calculate, [
        "absDuration",
      ]),
      ...pickTyped<DurationFormat, "formatDuration">(format, [
        "formatDuration",
      ]),
    };
  });
}
