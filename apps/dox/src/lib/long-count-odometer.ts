/**
 * The Long Count Odometer as facts: a Long Count and a correlation as typed, the day they name
 * with its three counts, what one of each place is in days, and what stepping a place up or down
 * does. A step is plain date arithmetic: build the day, `addDate` or `subtractDate` the place's
 * days, read the counts back. The tool does no Maya arithmetic of its own.
 *
 * No DOM. The WebMCP tool and the mount call the same functions, and every printed call is the
 * library's own.
 */
import {
  ODOMETER_PRESETS,
  PLACE_UNITS,
  PLACE_ZERO,
  type OdometerPreset,
} from "~/data/long-count-odometer-presets";
import type { CalendricalCall } from "./calendrical-adapter-types";
import { literal } from "./literal";
import { numberOf } from "./call-probes";
import {
  correlationRefused,
  daysBetween,
  longCountReason,
  readDay,
  type DayReading,
} from "./maya-calls";
import type { MayaLib } from "./maya-lib";
import { readersDate } from "./year-input";

export {
  ODOMETER_PRESETS,
  PLACE_UNITS,
} from "~/data/long-count-odometer-presets";

export const CUSTOM_PRESET_ID = "custom";

// ---------------------------------------------------------------------------
// State and arguments
// ---------------------------------------------------------------------------

/** The two fields as typed. Neither is trimmed or padded; the library judges both. */
export interface OdometerState {
  longCount: string;
  correlation: string;
}

export interface LongCountOdometerArgs {
  preset?: string;
  longCount?: string;
  correlation?: string;
}

type Odometer = Pick<MayaLib, "maya" | "plain">;

const FIRST_PRESET = ODOMETER_PRESETS[0]!;

/** A preset as controls. Today's count is read from the clock under the preset's correlation. */
export function presetState(
  lib: Pick<MayaLib, "maya">,
  preset: OdometerPreset,
): OdometerState {
  if (preset.longCount !== null) {
    return { longCount: preset.longCount, correlation: preset.correlation };
  }
  const c = numberOf(preset.correlation);
  const today =
    c.kind === "number"
      ? lib.maya.convertDateToMayaLongCount(readersDate(), c.value)
      : "";
  return { longCount: today, correlation: preset.correlation };
}

/** Whether the args seed anything. */
export function isSeeded(args: LongCountOdometerArgs): boolean {
  return Object.values(args).some((v) => v !== undefined);
}

/**
 * Seed arguments as controls: a preset fills what is missing, and text from a link is kept as
 * typed (an empty string is a cleared field, which is a state).
 */
export function readArgs(
  lib: Pick<MayaLib, "maya">,
  args: LongCountOdometerArgs,
): OdometerState {
  const named = ODOMETER_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(lib, named ?? FIRST_PRESET);
  if (args.longCount !== undefined) state.longCount = args.longCount;
  if (args.correlation !== undefined) state.correlation = args.correlation;
  return state;
}

/**
 * What the server-rendered markup shows before the library loads: the named preset's text (a
 * preset with no fixed count, "today", is empty until the mount reads the clock), then the
 * link's own text over it.
 */
export function seedState(args: LongCountOdometerArgs): {
  state: OdometerState;
  preset: string;
} {
  const named =
    ODOMETER_PRESETS.find((p) => p.id === args.preset) ?? FIRST_PRESET;
  const state = {
    longCount: args.longCount ?? named.longCount ?? "",
    correlation: args.correlation ?? named.correlation,
  };
  const typed = args.longCount !== undefined || args.correlation !== undefined;
  return { state, preset: typed ? CUSTOM_PRESET_ID : named.id };
}

/** The preset the state matches, or `custom`. */
export function matchPreset(
  lib: Pick<MayaLib, "maya">,
  state: OdometerState,
): string {
  const hit = ODOMETER_PRESETS.find((p) => {
    const s = presetState(lib, p);
    return (
      s.longCount === state.longCount && s.correlation === state.correlation
    );
  });
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `{ preset }` alone while the state matches one, else both fields. */
export function permalinkOf(
  lib: Pick<MayaLib, "maya">,
  state: OdometerState,
): Record<string, unknown> {
  const preset = matchPreset(lib, state);
  return preset === CUSTOM_PRESET_ID
    ? { longCount: state.longCount, correlation: state.correlation }
    : { preset };
}

// ---------------------------------------------------------------------------
// Place values
// ---------------------------------------------------------------------------

export interface PlaceValue {
  place: string;
  /** The days between the zero count and one of this place; `null` when a count has no day. */
  days: number | null;
  calls: CalendricalCall[];
}

const placeCache = new WeakMap<object, Map<number, readonly PlaceValue[]>>();

/** What one of each place is in days under `c`: the library's own, memoised per `(lib, c)`. */
export function placeValues(lib: Odometer, c: number): readonly PlaceValue[] {
  let byCorrelation = placeCache.get(lib);
  if (byCorrelation === undefined) {
    byCorrelation = new Map();
    placeCache.set(lib, byCorrelation);
  }
  const hit = byCorrelation.get(c);
  if (hit !== undefined) return hit;
  const build = (text: string): [string, CalendricalCall] => {
    const iso = lib.maya.buildDateFromMayaLongCount(text, c);
    return [
      iso,
      {
        call: `buildDateFromMayaLongCount(${literal(text)}, ${c})`,
        result: iso,
      },
    ];
  };
  const [zero, zeroCall] = build(PLACE_ZERO);
  const values = PLACE_UNITS.map(({ place, unit }): PlaceValue => {
    const [iso, call] = build(unit);
    if (zero === "" || iso === "")
      return { place, days: null, calls: [zeroCall, call] };
    const diff = daysBetween(lib, zero, iso);
    return {
      place,
      days: Number.isFinite(diff.days) ? diff.days : null,
      calls: [zeroCall, call, diff.call],
    };
  });
  byCorrelation.set(c, values);
  return values;
}

// ---------------------------------------------------------------------------
// Facts
// ---------------------------------------------------------------------------

export type ReadFacts = {
  kind: "read";
  /** The library's own text for the count. */
  longCount: string;
  /** The count split into its five places, as the library writes them. */
  places: readonly string[];
  iso: string;
  reading: Extract<DayReading, { kind: "read" }>;
  placeValues: readonly PlaceValue[];
  calls: CalendricalCall[];
};

export type OdometerFacts =
  | { kind: "blank" | "not-a-number"; field: "longCount" | "correlation" }
  | { kind: "correlation-refused"; calls: CalendricalCall[] }
  | { kind: "long-count-refused"; calls: CalendricalCall[] }
  | { kind: "out-of-range"; calls: CalendricalCall[] }
  | ReadFacts;

export type StepFacts =
  | {
      kind: "stepped";
      /** The place stepped (an index into `PLACE_UNITS`) and the direction. */
      place: number;
      sign: 1 | -1;
      from: ReadFacts;
      to: ReadFacts;
      /** Indexes of the places whose text changed. */
      changed: readonly number[];
      calls: CalendricalCall[];
    }
  | {
      kind: "past-range";
      place: number;
      sign: 1 | -1;
      calls: CalendricalCall[];
    }
  /** There is no count to step: the fields do not read. */
  | { kind: "unread"; from: OdometerFacts };

const placesOf = (longCount: string): string[] => longCount.split(".");

/** The two fields read with the library, the one place every call of the tool starts. */
export function odometerFacts(
  lib: Odometer,
  input: OdometerState,
): OdometerFacts {
  const c = numberOf(input.correlation);
  if (c.kind !== "number") return { kind: c.kind, field: "correlation" };
  if (input.longCount === "") return { kind: "blank", field: "longCount" };
  const probe = correlationRefused(lib, c.value);
  if (probe.refused)
    return { kind: "correlation-refused", calls: [probe.call] };
  const iso = lib.maya.buildDateFromMayaLongCount(input.longCount, c.value);
  const built = {
    call: `buildDateFromMayaLongCount(${literal(input.longCount)}, ${c.value})`,
    result: iso,
  };
  if (iso === "") {
    const why = longCountReason(lib, input.longCount);
    return {
      kind: why.kind === "refused" ? "long-count-refused" : "out-of-range",
      calls: [built, ...why.calls],
    };
  }
  const reading = readDay(lib, iso, c.value);
  if (reading.kind !== "read") {
    return { kind: "long-count-refused", calls: [built, ...reading.calls] };
  }
  return {
    kind: "read",
    longCount: reading.longCount,
    places: placesOf(reading.longCount),
    iso,
    reading,
    placeValues: placeValues(lib, c.value),
    calls: [built, ...reading.calls],
  };
}

/**
 * One step of one place, up (`sign` 1) or down (-1): build the day, add or subtract the place's
 * days, read the counts back. A `""` from the arithmetic or the read is the end of the range.
 */
export function stepFacts(
  lib: Odometer,
  input: OdometerState,
  place: number,
  sign: 1 | -1,
): StepFacts {
  const from = odometerFacts(lib, input);
  if (from.kind !== "read") return { kind: "unread", from };
  const days = from.placeValues[place]?.days ?? null;
  if (days === null)
    return { kind: "past-range", place, sign, calls: from.calls.slice(0, 1) };
  const c = numberOf(input.correlation);
  if (c.kind !== "number") return { kind: "unread", from };
  const op = sign > 0 ? "addDate" : "subtractDate";
  const next =
    sign > 0
      ? lib.plain.addDate(from.iso, { days })
      : lib.plain.subtractDate(from.iso, { days });
  const step = {
    call: `${op}(${literal(from.iso)}, { days: ${days} })`,
    result: next,
  };
  const head = [from.calls[0]!, step];
  if (next === "") return { kind: "past-range", place, sign, calls: head };
  const reading = readDay(lib, next, c.value);
  if (reading.kind !== "read") {
    return {
      kind: "past-range",
      place,
      sign,
      calls: [...head, ...reading.calls],
    };
  }
  const to: ReadFacts = {
    kind: "read",
    longCount: reading.longCount,
    places: placesOf(reading.longCount),
    iso: next,
    reading,
    placeValues: from.placeValues,
    calls: [...head, ...reading.calls],
  };
  const changed = to.places.flatMap((text, i) =>
    text === from.places[i] ? [] : [i],
  );
  return { kind: "stepped", place, sign, from, to, changed, calls: to.calls };
}
