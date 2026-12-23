/**
 * What the library says about one day number kept month after month, for Same Lunar Day Every
 * Month. Step n is one add of n months to the start date, never the add of a step to the step
 * before, so a month that moves the date does not move the months after it.
 *
 * A date the add returns is read back: the start's number printed once or twice, or another
 * number the date moved to. Where the add returns nothing under `reject`, the same add under
 * `constrain` says which month it was and whether the month skips the number or prints it once.
 * Nothing under `constrain` either is past the range.
 *
 * No DOM. The mount and the WebMCP tool call the same `sameLunarDay`.
 */
import type { Overflow } from "@northguild/gmt";
import type { CalendricalRow } from "./calendrical-calendars";
import { fieldOf, readCall } from "./calendrical-calls";
import type { CalendricalCall, CalendricalLib } from "./calendrical-lib";
import { isoText, NO_CALENDAR_DATE } from "./calendrical-text";

/** The calendars whose day numbers are printed ones. */
export type PrintedDayId = Extract<
  CalendricalRow,
  { kind: "lunisolarPrintedDay" }
>["id"];

/** The start and the eleven to twelve month starts after it: a lunar year and one month. */
export const STEP_COUNT = 13;

/** The most calls a step prints: the start's read, the step's add and the build that shows why. */
export const MAX_CALL_LINES = 3;

export interface SameDayInput {
  calendar: PrintedDayId;
  start: string;
  overflow: Overflow;
}

export type SameDayStep =
  | { kind: "once"; step: number; code: string; date: string }
  | {
      kind: "twice";
      step: number;
      code: string;
      date: string;
      /** Which of the two `date` is. */
      place: "first" | "second";
      other: string;
    }
  | {
      kind: "moved";
      step: number;
      code: string;
      date: string;
      number: number;
    }
  | { kind: "none"; step: number; code: string; why: "skipped" | "single" }
  | { kind: "outside"; step: number };

/** The start date as the library read it. */
export interface SameDayStart {
  date: string;
  year: number;
  code: string;
  day: number;
  /** `"first"` or `"second"` of two, `""` where the number is printed once. */
  place: string;
  dayOfYear: number;
  daysInYear: number;
}

export type SameDayFacts =
  | { kind: "refused"; calls: CalendricalCall[] }
  | { kind: "out-of-range"; calls: CalendricalCall[] }
  | {
      kind: "ready";
      start: SameDayStart;
      steps: readonly SameDayStep[];
      /** The calls behind each step, by step. */
      calls: readonly (readonly CalendricalCall[])[];
    };

interface Read {
  year: number;
  code: string;
  day: number;
  place: string;
  dayOfYear: number;
  daysInYear: number;
  call: CalendricalCall;
}

function readDate(
  lib: CalendricalLib,
  calendar: PrintedDayId,
  date: string,
): Read | { call: CalendricalCall; year: null } {
  const read = lib.adapters[calendar].read(date);
  if (read.kind === "refused") {
    return { call: { call: read.call, result: "" }, year: null };
  }
  const place = fieldOf(read.fields, "repeatedDay");
  return {
    year: Number(fieldOf(read.fields, "year")),
    code: fieldOf(read.fields, "monthCode"),
    day: Number(fieldOf(read.fields, "day")),
    place: place === "null" ? "" : place,
    dayOfYear: Number(fieldOf(read.fields, "dayOfYear")),
    daysInYear: Number(fieldOf(read.fields, "daysInYear")),
    call: readCall(read),
  };
}

function stepOf(
  lib: CalendricalLib,
  input: SameDayInput,
  start: SameDayStart,
  startCall: CalendricalCall,
  step: number,
): { facts: SameDayStep; calls: CalendricalCall[] } {
  const { calendar, overflow } = input;
  const adapter = lib.adapters[calendar];
  const add = adapter.add(start.date, { months: step }, overflow);
  const outside = {
    facts: { kind: "outside" as const, step },
    calls: [startCall, add],
  };
  const date =
    add.result !== "" || overflow === "constrain"
      ? add.result
      : adapter.add(start.date, { months: step }, "constrain").result;
  if (date === "") return outside;
  const read = readDate(lib, calendar, date);
  if (read.year === null) return outside;
  const { code, day, year, place } = read;
  const build = (repeatedDay?: "first" | "second") =>
    adapter.buildFromYear(year, code, start.day, repeatedDay);
  if (add.result === "") {
    // The start's number is there, so the month prints it once and the start was the second.
    const why = day === start.day ? "single" : "skipped";
    return {
      facts: { kind: "none", step, code, why },
      calls: [startCall, add, build(why === "single" ? "second" : undefined)],
    };
  }
  if (day !== start.day) {
    return {
      facts: { kind: "moved", step, code, date, number: day },
      calls: [startCall, add, build()],
    };
  }
  if (place === "") {
    return {
      facts: { kind: "once", step, code, date },
      calls: [startCall, add],
    };
  }
  const which = place === "second" ? "second" : "first";
  const other = build(which === "first" ? "second" : "first");
  return {
    facts: {
      kind: "twice",
      step,
      code,
      date,
      place: which,
      other: other.result,
    },
    calls: [startCall, add, other],
  };
}

/** What the library says about `input`: the start and each month after it. */
export function sameLunarDay(
  lib: CalendricalLib,
  input: SameDayInput,
): SameDayFacts {
  const text = isoText(lib, input.start, "en");
  if (text.result === "") return { kind: "refused", calls: [text] };
  const read = readDate(lib, input.calendar, input.start);
  if (read.year === null) return { kind: "out-of-range", calls: [read.call] };
  const { call, ...fields } = read;
  const start: SameDayStart = { date: input.start, ...fields };
  const steps = Array.from({ length: STEP_COUNT }, (_, step) =>
    stepOf(lib, input, start, call, step),
  );
  return {
    kind: "ready",
    start,
    steps: steps.map((s) => s.facts),
    calls: steps.map((s) => s.calls),
  };
}

/** What a month with no such date reads: a correct answer, not NO SIGNAL. */
export const NO_DATE = "no date";

/** The date of a step, `""` where it has none. */
export const dateOfStep = (step: SameDayStep): string =>
  "date" in step ? step.date : "";

/** The "What happened" text of a step: one of five, or no date in this calendar. */
export function happenedText(step: SameDayStep, day: number): string {
  switch (step.kind) {
    case "once":
      return "kept";
    case "twice":
      return `${step.place} of two`;
    case "moved":
      return `moved from day ${day}`;
    case "none":
      return NO_DATE;
    case "outside":
      return NO_CALENDAR_DATE;
  }
}
