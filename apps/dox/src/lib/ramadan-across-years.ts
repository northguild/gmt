/**
 * What Ramadan Across Years reads: the month `M09` of eight years by one rule, each year's first
 * and last day, its length and how far it moved from the year before. The page's mount and the
 * WebMCP tool call the same `ramadanYears`.
 *
 * Every date and count is the library's. No DOM and no clock: the reader's date is passed in.
 */
import { CRESCENT_RANGE } from "~/data/crescent-examples";
import type { CalendricalCall } from "./calendrical-adapter-types";
import { printedCall } from "./call-probes";
import { daysApart, refusedField, startOf } from "./crescent-calls";
import type { CrescentState } from "./crescent-fields";
import type { CrescentLib } from "./crescent-lib";
import {
  criterionFrom,
  crescentYear,
  exampleOf,
  type CriterionProblem,
} from "./crescent-state";
import {
  fitWindows,
  YEAR_COUNT,
  type Bar,
  type FitTick,
} from "./iso-window-fit";

export const MONTH = "M09";
export const NEXT_MONTH = "M10";

/**
 * The most lines the calls of one year and its probes print: the two starts, the last day, the
 * length, the year before's start, that start a year later and the move.
 */
export const MAX_CALL_LINES = 7;

export interface RamadanInput {
  /** The first year as typed. */
  firstYear: string;
  criterion: CrescentState;
  /** The reader's date, ISO. */
  today: string;
}

/**
 * `"no-date"` is a correct answer, `"refused"` a value the library does not take, `"past"` a year
 * after the calendar's last one.
 */
type YearStatus = "date" | "no-date" | "refused" | "past";

export interface RamadanYear {
  year: number;
  status: YearStatus;
  /** The first and last day of `M09` and the first day of `M10`; `""` where there is none. */
  first: string;
  last: string;
  nextMonth: string;
  days: number | null;
  /** How many days earlier in the ISO year the month starts than the year before. */
  daysEarlier: number | null;
  calls: CalendricalCall[];
}

export interface RamadanFacts {
  /** `null` for text that is no year of the calendar. */
  firstYear: number | null;
  years: RamadanYear[];
  /** Each year's bar on the one axis, from its first day to the first day of the next month. */
  bars: (Bar | null)[];
  ticks: FitTick[];
  /** The first of these starts on or after the reader's date; `null` when it is not among them. */
  next: { first: string; year: number } | null;
  /** The ISO year in which two of these months start, if there is one. */
  twice: { isoYear: string; first: string; second: string } | null;
  problem: CriterionProblem | null;
  problemCalls: CalendricalCall[];
}

const unread = (year: number, status: YearStatus): RamadanYear => ({
  year,
  status,
  first: "",
  last: "",
  nextMonth: "",
  days: null,
  daysEarlier: null,
  calls: [],
});

/** One year. `previous` is the year before's first day, `""` where there is none. */
function readYear(
  lib: CrescentLib,
  criterion: Parameters<typeof startOf>[1],
  year: number,
  previous: string,
): RamadanYear {
  const start = startOf(lib, criterion, year, MONTH);
  const calls = [start.call];
  const first = start.start;
  if (first === "") return { ...unread(year, "no-date"), calls };
  const after = startOf(lib, criterion, year, NEXT_MONTH);
  calls.push(after.call);
  let last = "";
  let days: number | null = null;
  if (after.start !== "") {
    last = lib.plain.subtractDate(after.start, { days: 1 });
    const length = daysApart(lib, first, after.start);
    days = length.days;
    calls.push(
      printedCall("subtractDate", [after.start, { days: 1 }], last),
      length.call,
    );
  }
  let daysEarlier: number | null = null;
  if (previous !== "") {
    const later = lib.plain.addDate(previous, { years: 1 });
    const moved = daysApart(lib, first, later);
    daysEarlier = moved.days;
    calls.push(
      printedCall("addDate", [previous, { years: 1 }], later),
      moved.call,
    );
  }
  return {
    year,
    status: "date",
    first,
    last,
    nextMonth: after.start,
    days,
    daysEarlier,
    calls,
  };
}

/** The start on or after `today`, known only where the start before it is earlier than `today`. */
function nextStart(
  years: readonly RamadanYear[],
  previous: string,
  today: string,
): RamadanFacts["next"] {
  /* ISO dates of these years sort as text. */
  const i = years.findIndex((y) => y.first !== "" && y.first >= today);
  const before = i === 0 ? previous : (years[i - 1]?.first ?? "");
  const hit = years[i];
  return hit === undefined || before === "" || before >= today
    ? null
    : { first: hit.first, year: hit.year };
}

function twiceIn(years: readonly RamadanYear[]): RamadanFacts["twice"] {
  const firsts = years.map((y) => y.first).filter((first) => first !== "");
  for (let i = 1; i < firsts.length; i += 1) {
    const isoYear = firsts[i]!.slice(0, "YYYY".length);
    if (firsts[i - 1]!.startsWith(isoYear)) {
      return { isoYear, first: firsts[i - 1]!, second: firsts[i]! };
    }
  }
  return null;
}

/** Nothing to compare: a first year or a typed value the library is not asked about. */
const nothing = (
  firstYear: number | null,
  problem: RamadanFacts["problem"],
): RamadanFacts => ({
  firstYear,
  years:
    firstYear === null
      ? []
      : Array.from({ length: YEAR_COUNT }, (_, i) =>
          unread(
            firstYear + i,
            firstYear + i > CRESCENT_RANGE.lastYear ? "past" : "refused",
          ),
        ),
  bars: [],
  ticks: [],
  next: null,
  twice: null,
  problem,
  problemCalls: [],
});

/** The eight years, read one at a time with a turn of the slicer between; `null` once aborted. */
export async function ramadanYears(
  lib: CrescentLib,
  input: RamadanInput,
  signal: AbortSignal,
  slicer?: { turn(): Promise<void> },
): Promise<RamadanFacts | null> {
  const firstYear = crescentYear(input.firstYear);
  const read = criterionFrom(input.criterion);
  if (read.kind !== "criterion") {
    return nothing(firstYear, read.problem);
  }
  if (firstYear === null) return nothing(null, null);

  const before = startOf(lib, read.criterion, firstYear - 1, MONTH);
  const years: RamadanYear[] = [];
  for (let i = 0; i < YEAR_COUNT; i += 1) {
    if (signal.aborted) return null;
    const year = firstYear + i;
    const previous = i === 0 ? before.start : years[i - 1]!.first;
    const row =
      year > CRESCENT_RANGE.lastYear
        ? unread(year, "past")
        : readYear(lib, read.criterion, year, previous);
    if (i === 0 && previous !== "") row.calls.unshift(before.call);
    years.push(row);
    await slicer?.turn();
  }
  if (signal.aborted) return null;

  /* One probe says whether a value of the rule is at fault for a year with no date. */
  let problem: RamadanFacts["problem"] = null;
  let problemCalls: CalendricalCall[] = [];
  if (years.some((y) => y.status === "no-date")) {
    const fault = refusedField(lib, read.criterion, exampleOf(input.criterion));
    if (fault !== null) {
      problem = { field: fault.field, code: fault.reason };
      problemCalls = fault.calls;
      if (fault.reason === "refused") {
        for (const y of years) if (y.status !== "past") y.status = "refused";
      }
    }
  }

  const { bars, ticks } = fitWindows(
    lib.plain,
    years.map((y) => [{ from: y.first, to: y.nextMonth }]),
  );
  return {
    firstYear,
    years,
    bars: bars.map((row) => row[0] ?? null),
    ticks,
    next: nextStart(years, before.start, input.today),
    twice: twiceIn(years),
    problem,
    problemCalls,
  };
}
