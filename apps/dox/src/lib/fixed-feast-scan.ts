/**
 * The Fixed Feast Finder's scan of a window of years. Pure and asynchronous: for each year and
 * each lane it asks the library's `holidayDates` where the rule falls, so a year reads 0, 1 or 2
 * ISO dates. The slicer hands the main thread back after each year read, and an aborted `signal`
 * stops the scan before the next one: nothing is read after an abort.
 *
 * This and `holiday-lib.ts` are the only places `holidayDates` is called. The scan holds no
 * calendar rule: a lane the library refuses (`rule` is not valid) reads no date in any year.
 */
import type { FeastLib, FeastRule, FeastRow } from "./fixed-feast-finder";
import { libraryRule } from "./holiday-computed";

/** One lane's dates in one year. */
export interface FeastYear {
  year: number;
  row: FeastRow;
  dates: readonly string[];
}

/** A rule's ISO dates in one year: 0, 1 or 2. The one place the Finder asks the library. */
export function datesIn(
  lib: Pick<FeastLib, "holiday" | "computed">,
  rule: FeastRule["rule"],
  year: number,
): readonly string[] {
  return lib.holiday.holidayDates(libraryRule(rule, lib.computed), year);
}

/** The thing that hands the thread back; `createSlicer()` is the page's, a test steps its own. */
interface Slicer {
  turn(): Promise<void>;
}

/** The years already read for one month and day, by year: each holds every valid lane's dates. */
export type KnownYears = Map<number, readonly FeastYear[]>;

/**
 * Every lane's dates for each year from `fromYear` to `toYear`, in year order. A year already in
 * `known` is not read again; a year read is added to it, so moving the window by a year reads one
 * year, not the window. `known` must hold years of these `rules` only: the caller starts a new one
 * when the month or day changes. A scan stopped by `signal` returns the years it has; read
 * `signal.aborted` to tell it from a complete one.
 */
export async function scanFeast(
  lib: Pick<FeastLib, "holiday" | "computed">,
  rules: readonly FeastRule[],
  fromYear: number,
  toYear: number,
  known: KnownYears,
  slicer: Slicer,
  signal?: AbortSignal,
): Promise<FeastYear[]> {
  const valid = rules.filter(({ rule }) =>
    lib.holiday.isValidHolidayRule(libraryRule(rule, lib.computed)),
  );
  const years: FeastYear[] = [];
  for (let year = fromYear; year <= toYear; year += 1) {
    let read = known.get(year);
    if (read === undefined) {
      if (signal?.aborted === true) return years;
      read = valid.map(({ row, rule }) => ({
        year,
        row,
        dates: datesIn(lib, rule, year),
      }));
      known.set(year, read);
      await slicer.turn();
    }
    years.push(...read);
  }
  return years;
}
