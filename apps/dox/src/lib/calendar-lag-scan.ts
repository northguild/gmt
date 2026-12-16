/**
 * The Calendar Lag Ruler's scan of a window of years for one calendar. Pure and asynchronous: it
 * reads 1 January of each year with `lagAt`, and between two years whose readings differ it
 * bisects the days (`stepsBetween`) to the first ISO day of the new reading. The slicer hands the
 * main thread back between years, and an aborted `signal` stops the scan before the next year.
 *
 * The scan holds no calendar rule: every reading and every step day is the library's answer.
 */
import type { GregoryMonthId } from "./calendrical-calendars";
import type { CalendricalLib } from "./calendrical-lib";
import {
  isoJan1,
  lagAt,
  readingKey,
  stepsBetween,
  type LagReading,
  type LagStep,
} from "./calendar-lag-ruler";

/** The reading on 1 January of a year. */
interface YearReading {
  year: number;
  reading: LagReading;
}

/** A step and the year whose 1 January starts the pair of years it was found between. */
export interface ScanStep extends LagStep {
  year: number;
}

export interface LagScan {
  id: GregoryMonthId;
  /** One reading per year the library read, in year order. */
  readings: readonly YearReading[];
  /** Every step between 1 January of the first year and 1 January of the last, in order. */
  steps: readonly ScanStep[];
  /** `false` when the scan stopped on an abort before the last year. */
  complete: boolean;
}

/** The thing that hands the thread back; `createSlicer()` is the page's, a test steps its own. */
interface Slicer {
  turn(): Promise<void>;
}

export async function scanLag(
  lib: CalendricalLib,
  id: GregoryMonthId,
  fromYear: number,
  toYear: number,
  slicer: Slicer,
  signal?: AbortSignal,
): Promise<LagScan> {
  const readings: YearReading[] = [];
  const steps: ScanStep[] = [];
  const snapshot = (complete: boolean): LagScan => ({
    id,
    readings: [...readings],
    steps: [...steps],
    complete,
  });
  for (let year = fromYear; year <= toYear; year += 1) {
    if (signal?.aborted === true) return snapshot(false);
    const reading = lagAt(lib, id, isoJan1(year));
    if (reading !== null) {
      const last = readings.at(-1);
      if (
        last !== undefined &&
        last.year === year - 1 &&
        readingKey(last.reading) !== readingKey(reading)
      ) {
        const found = stepsBetween(lib, id, isoJan1(year - 1), isoJan1(year));
        if (found !== null) {
          steps.push(...found.map((s) => ({ ...s, year: year - 1 })));
        }
      }
      readings.push({ year, reading });
    }
    await slicer.turn();
  }
  return snapshot(signal?.aborted !== true);
}
