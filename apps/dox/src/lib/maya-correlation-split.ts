/**
 * Correlation Split as facts: one ISO date or Long Count read under two correlations, and the
 * days between the two answers. The state, the arguments and the permalink are here too, so the
 * mount and the WebMCP tool read the same code. No DOM.
 *
 * The site holds no calendar rule and no range. Every answer is a library call, and a reason for
 * an empty answer comes from asking the library again (`maya-calls.ts`). Text is passed as typed.
 */
import {
  SPLIT_PRESETS,
  type SplitPreset,
} from "~/data/maya-correlation-split-presets";
import type { CalendricalCall } from "./calendrical-adapter-types";
import { numberOf } from "./call-probes";
import {
  correlationEnds,
  correlationRefused,
  daysBetween,
  longCountReason,
  readDay,
  type DayReading,
} from "./maya-calls";
import type { MayaLib } from "./maya-lib";
import { literal } from "./literal";
import { readersDate } from "./year-input";

export { SPLIT_PRESETS } from "~/data/maya-correlation-split-presets";

export const CUSTOM_PRESET_ID = "custom";

export type SplitFrom = "date" | "long-count";

export interface SplitInput {
  from: SplitFrom;
  value: string;
  a: string;
  b: string;
}

/** The seed arguments: every key optional, text as typed. A preset fills what is missing. */
export interface MayaCorrelationSplitArgs {
  preset?: string;
  from?: SplitFrom;
  value?: string;
  a?: string;
  b?: string;
}

type Read = Extract<DayReading, { kind: "read" }>;

export type Column =
  | { kind: "blank"; of: "correlation" | "value" }
  | { kind: "not-a-number" }
  | { kind: "correlation-refused"; calls: CalendricalCall[] }
  | { kind: "value-refused"; calls: CalendricalCall[] }
  | { kind: "out-of-range"; calls: CalendricalCall[] }
  | { kind: "read"; iso: string; reading: Read; calls: CalendricalCall[] };

export type Shift =
  | { kind: "days"; days: number; calls: CalendricalCall[] }
  | {
      kind: "none";
      why: "columns" | "no-day-under-b";
      calls: CalendricalCall[];
    };

export interface SplitFacts {
  a: Column;
  b: Column;
  shift: Shift;
}

// ---------------------------------------------------------------------------
// Reading
// ---------------------------------------------------------------------------

const callsOfColumn = (c: Column): CalendricalCall[] =>
  "calls" in c ? c.calls : [];

function readColumn(
  lib: MayaLib,
  input: SplitInput,
  correlationText: string,
): Column {
  const number = numberOf(correlationText);
  if (number.kind === "blank") return { kind: "blank", of: "correlation" };
  if (number.kind === "not-a-number") return { kind: "not-a-number" };
  if (input.value === "") return { kind: "blank", of: "value" };
  const c = number.value;

  if (input.from === "date") {
    const reading = readDay(lib, input.value, c);
    if (reading.kind === "read") {
      return { kind: "read", iso: input.value, reading, calls: reading.calls };
    }
    return {
      kind:
        reading.field === "correlation"
          ? "correlation-refused"
          : "value-refused",
      calls: reading.calls,
    };
  }

  const iso = lib.maya.buildDateFromMayaLongCount(input.value, c);
  const calls = [
    {
      call: `buildDateFromMayaLongCount(${literal(input.value)}, ${literal(c)})`,
      result: iso,
    },
  ];
  if (iso === "") {
    const probe = correlationRefused(lib, c);
    calls.push(probe.call);
    if (probe.refused) return { kind: "correlation-refused", calls };
    const why = longCountReason(lib, input.value);
    calls.push(...why.calls);
    return {
      kind: why.kind === "out-of-range" ? "out-of-range" : "value-refused",
      calls,
    };
  }
  const reading = readDay(lib, iso, c);
  calls.push(...reading.calls);
  return reading.kind === "read"
    ? { kind: "read", iso, reading, calls }
    : { kind: "value-refused", calls };
}

function shiftOf(lib: MayaLib, input: SplitInput, a: Column, b: Column): Shift {
  if (a.kind !== "read" || b.kind !== "read") {
    return { kind: "none", why: "columns", calls: [] };
  }
  if (input.from === "long-count") {
    const diff = daysBetween(lib, a.iso, b.iso);
    return { kind: "days", days: diff.days, calls: [diff.call] };
  }
  // The same Long Count under B, against the date as A reads it.
  // Column B read, so its correlation is a number.
  const cB = Number(input.b);
  const other = lib.maya.buildDateFromMayaLongCount(a.reading.longCount, cB);
  const built = {
    call: `buildDateFromMayaLongCount(${literal(a.reading.longCount)}, ${literal(cB)})`,
    result: other,
  };
  if (other === "") {
    return { kind: "none", why: "no-day-under-b", calls: [built] };
  }
  const diff = daysBetween(lib, input.value, other);
  return { kind: "days", days: diff.days, calls: [built, diff.call] };
}

export function splitFacts(lib: MayaLib, input: SplitInput): SplitFacts {
  const a = readColumn(lib, input, input.a);
  const b = readColumn(lib, input, input.b);
  return { a, b, shift: shiftOf(lib, input, a, b) };
}

/** Every call the facts made, in order: column A, column B, the shift. */
export function splitCalls(facts: SplitFacts): CalendricalCall[] {
  return [
    ...callsOfColumn(facts.a),
    ...callsOfColumn(facts.b),
    ...facts.shift.calls,
  ];
}

/** The most lines the calls frame ever prints: both columns' reads and probes, and the shift. */
export const MAX_CALL_LINES = 16;

/** One line a call: strings as source, results the probes already printed as written. */
export function callsText(facts: SplitFacts): string {
  return splitCalls(facts)
    .map(
      (c) =>
        `${c.call}; // ${c.result.startsWith("{") ? c.result : literal(c.result)}`,
    )
    .join("\n");
}

/** Whether either column found the value text refused: the value field shows NO SIGNAL once. */
export const valueRefused = (facts: SplitFacts): boolean =>
  facts.a.kind === "value-refused" || facts.b.kind === "value-refused";

/** The shift in words, saying which column is later. */
export function shiftSentence(shift: Shift): string {
  if (shift.kind === "none") {
    return shift.why === "no-day-under-b"
      ? "No day under B for this Long Count"
      : "Name both correlations and a value";
  }
  if (shift.days === 0) return "Same day";
  const n = Math.abs(shift.days);
  const unit = n === 1 ? "day" : "days";
  return `B is ${n} ${unit} ${shift.days > 0 ? "later" : "earlier"} than A`;
}

/**
 * The widest shift the library can print, read from its correlation ends: two correlations a day
 * count apart place the same Long Count that many days apart. Reserves a width; never shown.
 */
export function widestShift(lib: MayaLib): number {
  const ends = correlationEnds(lib);
  return ends.greatest - ends.least;
}

// ---------------------------------------------------------------------------
// State, arguments and permalink
// ---------------------------------------------------------------------------

const FIRST_PRESET = SPLIT_PRESETS[0]!;

/** A preset's value: its text, or the reader's date for the preset that stores none. */
export const presetValue = (p: SplitPreset): string => p.value ?? readersDate();

export function presetState(p: SplitPreset): SplitInput {
  return { from: p.from, value: presetValue(p), a: p.a, b: p.b };
}

export function isSeeded(args: MayaCorrelationSplitArgs): boolean {
  return Object.values(args).some((v) => v !== undefined);
}

/** Seed arguments as the state: a named preset (else the first), then each key given, even `""`. */
export function readArgs(args: MayaCorrelationSplitArgs): SplitInput {
  const named = SPLIT_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? FIRST_PRESET);
  if (args.from === "date" || args.from === "long-count") {
    state.from = args.from;
  }
  if (args.value !== undefined) state.value = args.value;
  if (args.a !== undefined) state.a = args.a;
  if (args.b !== undefined) state.b = args.b;
  return state;
}

/** The preset the state matches, or `custom`. */
export function matchPreset(state: SplitInput): string {
  const hit = SPLIT_PRESETS.find((p) => {
    const s = presetState(p);
    return (
      s.from === state.from &&
      s.value === state.value &&
      s.a === state.a &&
      s.b === state.b
    );
  });
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `{ preset }` alone while the state matches one, else every field. */
export function permalinkOf(state: SplitInput): Record<string, unknown> {
  const preset = matchPreset(state);
  return preset === CUSTOM_PRESET_ID
    ? { from: state.from, value: state.value, a: state.a, b: state.b }
    : { preset };
}
