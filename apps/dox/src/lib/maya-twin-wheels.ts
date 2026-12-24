/**
 * The Twin Wheels' facts: the window of one Calendar Round ending at a date, the size of each
 * ring, and what a day of the window reads. Pure and DOM-free; the mount and the WebMCP tool call
 * the same functions.
 *
 * The site holds no calendar rule. The window is the library's Calendar Round lookup, each ring's
 * size is a `diffDate` between two library results, and a day's place on a ring is another one,
 * so the facts test asserts `at < size` without any modular arithmetic here.
 */
import type { MayaHaabDate, MayaTzolkinDate } from "@northguild/gmt/types";
import {
  WHEELS_PRESETS,
  type WheelsPreset,
} from "~/data/maya-twin-wheels-presets";
import type { CalendricalCall } from "./calendrical-adapter-types";
import { numberOf, printedCall } from "./call-probes";
import { daysBetween, readDay, type DayReading } from "./maya-calls";
import type { MayaLib } from "./maya-lib";

export { WHEELS_PRESETS } from "~/data/maya-twin-wheels-presets";

export const CUSTOM_PRESET_ID = "custom";
/** The most calls one window and one day print; the facts test checks the real maximum. */
export const MAX_CALL_LINES = 22;

// ---------------------------------------------------------------------------
// State and arguments
// ---------------------------------------------------------------------------

export interface WheelsState {
  /** The end date as typed. */
  end: string;
  /** The correlation as typed. */
  correlation: string;
  /** The slider's value, from 0. */
  day: number;
}

export interface MayaTwinWheelsArgs {
  preset?: string;
  end?: string;
  correlation?: string;
  day?: number;
}

/** A preset as controls. `today` is the reader's date, which the template does not know (""). */
export function presetState(preset: WheelsPreset, today: string): WheelsState {
  return {
    end: preset.end ?? today,
    correlation: preset.correlation,
    day: preset.day ?? 0,
  };
}

export function isSeeded(args: MayaTwinWheelsArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

/** Seed arguments as controls; text is kept as typed so the library judges it. */
export function readArgs(args: MayaTwinWheelsArgs, today: string): WheelsState {
  const named = WHEELS_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? WHEELS_PRESETS[0]!, today);
  if (args.end !== undefined) state.end = args.end;
  if (args.correlation !== undefined) state.correlation = args.correlation;
  if (args.day !== undefined && Number.isInteger(args.day) && args.day >= 0) {
    state.day = args.day;
  }
  return state;
}

/** The preset the state matches, or `custom`. */
export function matchPreset(state: WheelsState, today: string): string {
  const hit = WHEELS_PRESETS.find((p) => {
    const s = presetState(p, today);
    return (
      s.end === state.end &&
      s.correlation === state.correlation &&
      s.day === state.day
    );
  });
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `{ preset }` alone while the state matches one, else the three values. */
export function permalinkOf(
  state: WheelsState,
  today: string,
): Record<string, unknown> {
  const preset = matchPreset(state, today);
  return preset === CUSTOM_PRESET_ID
    ? { end: state.end, correlation: state.correlation, day: state.day }
    : { preset };
}

// ---------------------------------------------------------------------------
// The window
// ---------------------------------------------------------------------------

export type Ready = {
  kind: "ready";
  /** The first day of the window: the pair's previous Calendar Round. */
  start: string;
  end: string;
  /** Days from `start` to `end`: one Calendar Round. */
  span: number;
  sizes: { tzolkin: number; haab: number };
  /** The pair both ends carry. */
  pair: { tzolkin: MayaTzolkinDate; haab: MayaHaabDate };
  correlation: number;
  calls: CalendricalCall[];
};

export type Wheels =
  | { kind: "blank" | "not-a-number" }
  | { kind: "correlation-refused" | "end-refused"; calls: CalendricalCall[] }
  | { kind: "idle"; why: "round" | "ring"; calls: CalendricalCall[] }
  | Ready;

interface WheelsInput {
  end: string;
  correlation: string;
}

const NO_RESULT: unique symbol = Symbol("no result");

/** One ring's size: the days between the pair's two latest places on or before the start. */
function ringSize(
  lib: MayaLib,
  name: "buildDateFromMayaTzolkin" | "buildDateFromMayaHaab",
  position: MayaTzolkinDate | MayaHaabDate,
  start: string,
  before: string,
  correlation: number,
  calls: CalendricalCall[],
): number | typeof NO_RESULT {
  const build = lib.maya[name] as (
    p: MayaTzolkinDate | MayaHaabDate,
    on: string,
    c: number,
  ) => string;
  const previous = build(position, before, correlation);
  calls.push(printedCall(name, [position, before, correlation], previous));
  if (previous === "") return NO_RESULT;
  const gap = daysBetween(lib, previous, start);
  calls.push(gap.call);
  return gap.days;
}

export function wheelsFacts(lib: MayaLib, input: WheelsInput): Wheels {
  const c = numberOf(input.correlation);
  if (c.kind !== "number") return { kind: c.kind };
  // A box left empty is no question yet, not a refused one.
  if (input.end === "") return { kind: "blank" };
  const reading = readDay(lib, input.end, c.value);
  if (reading.kind === "refused") {
    return {
      kind:
        reading.field === "correlation" ? "correlation-refused" : "end-refused",
      calls: reading.calls,
    };
  }
  const calls = [...reading.calls];
  const dayBefore = (iso: string) => {
    const result = lib.plain.subtractDate(iso, { days: 1 });
    calls.push(printedCall("subtractDate", [iso, { days: 1 }], result));
    return result;
  };
  const beforeEnd = dayBefore(input.end);
  const start = lib.maya.buildDateFromMayaCalendarRound(
    reading.tzolkin,
    reading.haab,
    beforeEnd,
    c.value,
  );
  calls.push(
    printedCall(
      "buildDateFromMayaCalendarRound",
      [reading.tzolkin, reading.haab, beforeEnd, c.value],
      start,
    ),
  );
  if (start === "") return { kind: "idle", why: "round", calls };
  const span = daysBetween(lib, start, input.end);
  calls.push(span.call);
  const before = dayBefore(start);
  const tzolkin = ringSize(
    lib,
    "buildDateFromMayaTzolkin",
    reading.tzolkin,
    start,
    before,
    c.value,
    calls,
  );
  const haab = ringSize(
    lib,
    "buildDateFromMayaHaab",
    reading.haab,
    start,
    before,
    c.value,
    calls,
  );
  if (tzolkin === NO_RESULT || haab === NO_RESULT) {
    return { kind: "idle", why: "ring", calls };
  }
  return {
    kind: "ready",
    start,
    end: input.end,
    span: span.days,
    sizes: { tzolkin, haab },
    pair: { tzolkin: reading.tzolkin, haab: reading.haab },
    correlation: c.value,
    calls,
  };
}

// ---------------------------------------------------------------------------
// One day of the window
// ---------------------------------------------------------------------------

export interface DayFacts {
  iso: string;
  reading: Extract<DayReading, { kind: "read" }>;
  /** Places since the start day's own place on each ring. */
  at: { tzolkin: number; haab: number };
  /** The same pair's latest Calendar Round before this day, or "" when none is in range. */
  previousRound: string;
  calls: CalendricalCall[];
}

/**
 * What day `day` of the window reads (the window's first day is day 0). A day the library cannot
 * read gives `null`; no day inside a window can be one.
 */
export function dayFacts(
  lib: MayaLib,
  wheels: Ready,
  day: number,
): DayFacts | null {
  const calls: CalendricalCall[] = [];
  const iso = lib.plain.addDate(wheels.start, { days: day });
  calls.push(printedCall("addDate", [wheels.start, { days: day }], iso));
  const reading = readDay(lib, iso, wheels.correlation);
  calls.push(...reading.calls);
  if (reading.kind !== "read") return null;
  const place = (
    name: "buildDateFromMayaTzolkin" | "buildDateFromMayaHaab",
    position: MayaTzolkinDate | MayaHaabDate,
  ): number => {
    const build = lib.maya[name] as (
      p: MayaTzolkinDate | MayaHaabDate,
      on: string,
      c: number,
    ) => string;
    const latest = build(position, iso, wheels.correlation);
    calls.push(printedCall(name, [position, iso, wheels.correlation], latest));
    const gap = daysBetween(lib, latest, iso);
    calls.push(gap.call);
    return gap.days;
  };
  const at = {
    tzolkin: place("buildDateFromMayaTzolkin", wheels.pair.tzolkin),
    haab: place("buildDateFromMayaHaab", wheels.pair.haab),
  };
  const before = lib.plain.subtractDate(iso, { days: 1 });
  calls.push(printedCall("subtractDate", [iso, { days: 1 }], before));
  const previousRound = lib.maya.buildDateFromMayaCalendarRound(
    reading.tzolkin,
    reading.haab,
    before,
    wheels.correlation,
  );
  calls.push(
    printedCall(
      "buildDateFromMayaCalendarRound",
      [reading.tzolkin, reading.haab, before, wheels.correlation],
      previousRound,
    ),
  );
  return { iso, reading, at, previousRound, calls };
}
