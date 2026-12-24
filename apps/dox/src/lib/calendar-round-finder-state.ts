/**
 * The Calendar Round Finder's state: the presets as fields, the seed arguments and the permalink
 * the page and the WebMCP tool share, and the button that reads the four ordinals from the date.
 * No DOM. The facts are in `calendar-round-finder.ts`.
 */
import {
  FINDER_PRESETS,
  type FinderPreset,
} from "~/data/calendar-round-finder-presets";
import {
  FINDER_FIELDS,
  type CalendarRoundFinderArgs,
  type FinderInput,
  type FinderState,
} from "./calendar-round-finder";
import { numberOf } from "./call-probes";
import { readDay } from "./maya-calls";
import type { MayaLib } from "./maya-lib";
import { readersDate } from "./year-input";

export { FINDER_PRESETS } from "~/data/calendar-round-finder-presets";

export const CUSTOM_PRESET_ID = "custom";

/**
 * The Tzolkʼin and Haabʼ fields the library reads for `iso`, as the four ordinal inputs, or
 * `null` when it reads none. The "Read from the On or before date" button and the today preset.
 */
export function dayFields(
  lib: MayaLib,
  iso: string,
  correlation: string,
): Pick<FinderInput, "tzNumber" | "tzName" | "haabMonth" | "haabDay"> | null {
  const c = numberOf(correlation);
  if (c.kind !== "number") return null;
  const day = readDay(lib, iso, c.value);
  if (day.kind === "refused") return null;
  return {
    tzNumber: String(day.tzolkin.number),
    tzName: String(day.tzolkin.name),
    haabMonth: String(day.haab.month),
    haabDay: String(day.haab.day),
  };
}

// ---------------------------------------------------------------------------
// Presets, arguments and the permalink
// ---------------------------------------------------------------------------

const FIRST_PRESET = FINDER_PRESETS[0]!;

/** A preset's fields. The today preset's date is the reader's own day; its pair waits for `settle`. */
export function presetState(p: FinderPreset): FinderState {
  const { id, label: _label, description: _d, today, ...fields } = p;
  return {
    ...fields,
    ...(today === true ? { onOrBefore: readersDate() } : {}),
    preset: id,
  };
}

/**
 * A state whose preset reads the reader's own day, with the pair the library reads for that day
 * filled in. Any other state is returned as it is.
 */
export function settle(lib: MayaLib, state: FinderState): FinderState {
  const own = FINDER_PRESETS.find((p) => p.id === state.preset)?.today === true;
  if (!own) return state;
  return { ...state, ...dayFields(lib, state.onOrBefore, state.correlation) };
}

export function isSeeded(args: CalendarRoundFinderArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

/** Seed arguments as controls: the named preset (else the first), then each key as typed. */
export function readArgs(args: CalendarRoundFinderArgs): FinderState {
  const named = FINDER_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? FIRST_PRESET);
  let typed = false;
  for (const field of FINDER_FIELDS) {
    const text = args[field];
    if (typeof text === "string" && text !== "") {
      state[field] = text;
      typed = true;
    }
  }
  if (typed) state.preset = CUSTOM_PRESET_ID;
  return state;
}

/** The permalink payload: `{ preset }` alone while the fields are a preset's, else the values. */
export function permalinkOf(state: FinderState): Record<string, unknown> {
  if (state.preset !== CUSTOM_PRESET_ID) return { preset: state.preset };
  return Object.fromEntries(FINDER_FIELDS.map((f) => [f, state[f]]));
}
