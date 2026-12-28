/**
 * What the library says about a whole lunar year, for Almanac Year Grid: each month told number by
 * number, the year's totals and place in its cycle, and the chosen cell with the calls that read
 * it. A year the calendar does not hold whole is `outside`, a correct answer; typed text the
 * library refuses is `refused` (NO SIGNAL).
 *
 * No DOM. The mount and the WebMCP tool call the same `gridFacts`.
 */
import { fieldOf, readCall } from "./calendrical-calls";
import type { CalendricalCall, CalendricalLib } from "./calendrical-lib";
import { calendricalReader } from "./lunar-reader";
import {
  LAST_NUMBER,
  codeIn,
  printedMonth,
  type PrintedDayId,
  type PrintedMonth,
} from "./printed-days";
import type { PrintedMonthInput } from "./printed-month-state";
import { INTEGER } from "./year-input";

export type YearGridInput = PrintedMonthInput;

/** A year read month by month. The totals are counted from the months. */
export interface YearRead {
  kind: "ok";
  year: number;
  months: readonly PrintedMonth[];
  days: number;
  skipped: number;
  repeated: number;
  /** The year's place as the library reads it; `royalYear` is `""` where the calendar has none. */
  rabjung: string;
  yearInRabjung: string;
  royalYear: string;
  /** The read of the year's first day. */
  read: CalendricalCall;
}

type Outside = { kind: "outside"; calendar: PrintedDayId };
type YearGrid = YearRead | Outside;

type PrintedEntry = PrintedMonth["numbers"][number];

export type GridFacts =
  | {
      kind: "ok";
      grid: YearRead;
      month: PrintedMonth;
      /** The chosen printed number and what the month does with it. */
      number: number;
      entry: PrintedEntry;
      calls: readonly CalendricalCall[];
    }
  | Outside
  | { kind: "refused" };

/** The calls a reading prints: the year's read and the two builds of the chosen cell. */
export const MAX_CALL_LINES = 3;

const countOf = (
  months: readonly PrintedMonth[],
  kind: PrintedEntry["kind"],
): number =>
  months.reduce(
    (total, month) =>
      total + month.numbers.filter((n) => n.kind === kind).length,
    0,
  );

/** The months of `year` in order. */
export function yearGrid(
  lib: CalendricalLib,
  calendar: PrintedDayId,
  year: number,
): YearGrid {
  const adapter = lib.adapters[calendar];
  const months = calendricalReader(calendar, adapter, lib.plain)
    .months(year, [])
    .map((m) => printedMonth(lib, calendar, year, m.code, null));
  // The first and last years of the range are not whole, so they have no grid.
  if (months.length === 0 || months.some((m) => m.days === 0)) {
    return { kind: "outside", calendar };
  }
  const read = adapter.read(months[0]!.first);
  if (read.kind === "refused") return { kind: "outside", calendar };
  return {
    kind: "ok",
    year,
    months,
    days: months.reduce((total, m) => total + m.days, 0),
    skipped: countOf(months, "skipped"),
    repeated: countOf(months, "twice"),
    rabjung: fieldOf(read.fields, "rabjung"),
    yearInRabjung: fieldOf(read.fields, "yearInRabjung"),
    royalYear: fieldOf(read.fields, "royalYear"),
    read: readCall(read),
  };
}

/** The years already read, kept by a caller that asks for them again. */
export type YearGridCache = Map<string, YearGrid>;

/**
 * What the library says about `input`. A number past either end of the month is the end, and a
 * leap month the year lacks reads as the common month of that number.
 */
export function gridFacts(
  lib: CalendricalLib,
  input: YearGridInput,
  cache?: YearGridCache,
): GridFacts {
  const year = input.year.trim();
  const day = input.day.trim();
  if (!INTEGER.test(year) || !INTEGER.test(day)) return { kind: "refused" };
  const key = `${input.calendar} ${Number(year)}`;
  const grid = cache?.get(key) ?? yearGrid(lib, input.calendar, Number(year));
  cache?.set(key, grid);
  if (grid.kind === "outside") return grid;
  const code = codeIn(
    grid.months.map((m) => m.code),
    input.month,
  );
  const month = grid.months.find((m) => m.code === code);
  if (month === undefined) return { kind: "refused" };
  const number = Math.min(LAST_NUMBER, Math.max(1, Number(day)));
  const adapter = lib.adapters[input.calendar];
  return {
    kind: "ok",
    grid,
    month,
    number,
    entry: month.numbers[number - 1]!,
    calls: [
      grid.read,
      adapter.buildFromYear(grid.year, month.code, number),
      adapter.buildFromYear(grid.year, month.code, number, "second"),
    ],
  };
}
