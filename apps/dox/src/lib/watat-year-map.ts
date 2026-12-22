/**
 * What the library says about which Burmese years have the extra month and the extra day, for
 * Watat Year Map. A year's class comes from three builds and nothing else:
 *
 * - `buildFromYear(year, "M01", 1)` is `""` for a year the library does not read: "none";
 * - `buildFromYear(year, "M03L", 1)` is `""` unless the year has the extra month: "common" if so;
 * - `buildFromYear(year, "M03", 30)` is `""` unless Nayon has a 30th day: "watat" if so, else
 *   "big watat".
 *
 * The site holds no year length and no 19-year rule: the rows are 19 cells wide only so that the
 * pattern lines up for the reader, and no answer is computed from that width. `daysInYear` is the
 * library's own `diffDate` between two 1 Tagu dates.
 *
 * No DOM. The mount, the WebMCP tool and the chat widget call `watatWindow` and `watatYear`.
 */
import { BURMESE_RANGE } from "~/data/burmese-calendar";
import type { CalendricalLib } from "./calendrical-lib";
import { literal } from "./literal";
import { calendricalReader, printed, type MonthRow } from "./lunar-reader";

/**
 * The most lines the calls frame prints for one year: the walk's calls and the three that class
 * the year. The facts test reads every year of the widest window against it.
 */
export const MAX_CALL_LINES = 44;

/** The years in a row of the grid: a layout choice that lines the pattern up, never a rule. */
export const ROW_WIDTH = 19;
/** The rows of the grid. */
export const ROW_COUNT = 10;

type WatatKind = "common" | "watat" | "big watat" | "none";
export interface WatatCell {
  year: number;
  kind: WatatKind;
}
export interface WatatWindow {
  /** The first year of the first row: the row start at or below the year asked for. */
  firstYear: number;
  rows: readonly (readonly WatatCell[])[];
  counts: Record<WatatKind, number>;
}

/** The first year of the row that holds `year`. */
export const rowStart = (year: number): number =>
  Math.floor(year / ROW_WIDTH) * ROW_WIDTH;

/** `bounds` narrowed to whole rows: the slider steps a row at a time, so its ends are row starts. */
export const rowAligned = (bounds: {
  min: number;
  max: number;
}): { min: number; max: number } => ({
  min: Math.ceil(bounds.min / ROW_WIDTH) * ROW_WIDTH,
  max: rowStart(bounds.max),
});

/** The part of the library the window reads, so a test can count its calls. */
interface BuildLib {
  adapters: {
    burmese: {
      buildFromYear(
        year: number,
        monthCode: string,
        day: number,
      ): { result: string };
    };
  };
}

/** The class of one year, from its three builds. */
function watatCell(lib: BuildLib, year: number): WatatCell {
  const build = lib.adapters.burmese.buildFromYear;
  if (build(year, "M01", 1).result === "") return { year, kind: "none" };
  if (build(year, "M03L", 1).result === "") return { year, kind: "common" };
  return {
    year,
    kind: build(year, "M03", 30).result === "" ? "watat" : "big watat",
  };
}

/** The thing that hands the thread back; `createSlicer()` is the page's, a test steps its own. */
interface Slicer {
  turn(): Promise<void>;
}

interface WindowOptions {
  slicer?: Slicer;
  /** Cells read before, by year; the scan reads the rest and adds them. */
  known?: Map<number, WatatCell>;
}

const emptyCounts = (): Record<WatatKind, number> => ({
  common: 0,
  watat: 0,
  "big watat": 0,
  none: 0,
});

/**
 * The window of `ROW_COUNT` rows from the row that holds `firstYear`, read a row at a time with a
 * turn of the slicer between. `null` when `signal` stops the scan: no year is read after it.
 */
export async function watatWindow(
  lib: BuildLib,
  { firstYear }: { firstYear: number },
  signal: AbortSignal,
  { slicer, known = new Map() }: WindowOptions = {},
): Promise<WatatWindow | null> {
  const start = rowStart(firstYear);
  const rows: WatatCell[][] = [];
  const counts = emptyCounts();
  for (let r = 0; r < ROW_COUNT; r += 1) {
    const row: WatatCell[] = [];
    for (let c = 0; c < ROW_WIDTH; c += 1) {
      if (signal.aborted) return null;
      const year = start + r * ROW_WIDTH + c;
      let cell = known.get(year);
      if (cell === undefined) {
        cell = watatCell(lib, year);
        known.set(year, cell);
      }
      row.push(cell);
      counts[cell.kind] += 1;
    }
    rows.push(row);
    await slicer?.turn();
  }
  return { firstYear: start, rows, counts };
}

/** The facts of one year for its page. */
export type WatatYearFacts =
  | {
      kind: "ready";
      year: number;
      cell: WatatCell;
      months: readonly MonthRow[];
      /** Days from 1 Tagu of the year to 1 Tagu of the next, as the library counted them. */
      daysInYear: number | null;
      /** What `buildFromYear(year, "M03", 30)` answered: a date, or `""`. */
      nayon30: string;
      calls: readonly string[];
    }
  | { kind: "refused"; year: number }
  | { kind: "out-of-range"; year: number };

/**
 * One year's months, length and Nayon 30. A whole number the library does not read is
 * "out-of-range", a correct answer; text that is no whole number is "refused" (NO SIGNAL).
 */
export function watatYear(lib: CalendricalLib, year: number): WatatYearFacts {
  if (!Number.isInteger(year)) return { kind: "refused", year };
  const adapter = lib.adapters.burmese;
  const cell = watatCell(lib, year);
  if (cell.kind === "none") {
    return year >= BURMESE_RANGE.firstWholeYear &&
      year <= BURMESE_RANGE.lastWholeYear
      ? { kind: "refused", year }
      : { kind: "out-of-range", year };
  }
  const calls: string[] = [];
  const months = calendricalReader("burmese", adapter, lib.plain).months(
    year,
    calls,
  );
  const extraMonth = adapter.buildFromYear(year, "M03L", 1);
  printed(calls, extraMonth.call, extraMonth.result);
  const nayon = adapter.buildFromYear(year, "M03", 30);
  printed(calls, nayon.call, nayon.result);
  const first = adapter.buildFromYear(year, "M01", 1).result;
  const next = adapter.buildFromYear(year + 1, "M01", 1);
  const span =
    next.result === "" ? "" : lib.plain.diffDate(first, next.result, "days");
  const daysInYear = typeof span === "number" ? span : null;
  printed(
    calls,
    `diffDate(${literal(first)}, ${literal(next.result)}, "days")`,
    daysInYear,
  );
  return {
    kind: "ready",
    year,
    cell,
    months,
    daysInYear,
    nayon30: nayon.result,
    calls,
  };
}

/** Every call a year's page made, as the calls frame prints them. */
export const callsOfYear = (facts: WatatYearFacts): readonly string[] =>
  facts.kind === "ready" ? facts.calls : [];
