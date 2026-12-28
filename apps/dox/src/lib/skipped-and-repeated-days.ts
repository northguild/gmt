/**
 * What the library says about a lunar month's printed day numbers, for Skipped and Repeated Days:
 * the month told number by number, and the civil day the reader chose, with the calls that read
 * it. A year the calendar does not reach is `outside`, a correct answer; typed text the library
 * refuses is `refused` (NO SIGNAL).
 *
 * No DOM. The mount and the WebMCP tool call the same `dayFacts`.
 */
import { readCall } from "./calendrical-calls";
import type { CalendricalCall, CalendricalLib } from "./calendrical-lib";
import { calendricalReader } from "./lunar-reader";
import {
  civilDaysOf,
  codeIn,
  printedMonth,
  type CivilDay,
  type PrintedDayId,
  type PrintedMonth,
} from "./printed-days";
import type { PrintedMonthInput } from "./printed-month-state";
import { INTEGER } from "./year-input";

export type DayInput = PrintedMonthInput;

export type DayFacts =
  | {
      kind: "ok";
      month: PrintedMonth;
      date: string;
      number: number;
      /** The civil day of the month, counted from 1. */
      count: number;
      place: CivilDay["place"];
      calls: readonly CalendricalCall[];
    }
  | { kind: "outside"; calendar: PrintedDayId }
  | { kind: "refused" };

/** The most calls a reading prints: the read, the build back, and the build of a skipped number. */
export const MAX_CALL_LINES = 3;

/** The month codes of `year`, in order; none when the calendar does not reach the year. */
export function monthCodesOf(
  lib: CalendricalLib,
  calendar: PrintedDayId,
  year: number,
): string[] {
  return calendricalReader(calendar, lib.adapters[calendar], lib.plain)
    .months(year, [])
    .map((m) => m.code);
}

function callsOf(
  lib: CalendricalLib,
  calendar: PrintedDayId,
  month: PrintedMonth,
  day: CivilDay,
): CalendricalCall[] {
  const adapter = lib.adapters[calendar];
  const { year, code } = month;
  const read = adapter.read(day.date);
  const build = adapter.buildFromYear(
    year,
    code,
    day.number,
    day.place === "once" ? undefined : day.place,
  );
  const skipped = month.numbers.find((n) => n.kind === "skipped");
  return [
    read.kind === "refused" ? { call: read.call, result: "" } : readCall(read),
    build,
    ...(skipped === undefined
      ? []
      : [adapter.buildFromYear(year, code, skipped.number)]),
  ];
}

/** What the library says about `input`. A day past either end of the month is the end. */
export function dayFacts(lib: CalendricalLib, input: DayInput): DayFacts {
  const year = input.year.trim();
  const day = input.day.trim();
  if (!INTEGER.test(year) || !INTEGER.test(day)) return { kind: "refused" };
  const codes = monthCodesOf(lib, input.calendar, Number(year));
  if (codes.length === 0) return { kind: "outside", calendar: input.calendar };
  const code = codeIn(codes, input.month);
  if (code === null) return { kind: "refused" };
  const month = printedMonth(lib, input.calendar, Number(year), code, null);
  if (month.days === 0) return { kind: "outside", calendar: input.calendar };
  const count = Math.min(month.days, Math.max(1, Number(day)));
  const chosen = civilDaysOf(month)[count - 1]!;
  return {
    kind: "ok",
    month,
    date: chosen.date,
    number: chosen.number,
    count,
    place: chosen.place,
    calls: callsOf(lib, input.calendar, month, chosen),
  };
}
