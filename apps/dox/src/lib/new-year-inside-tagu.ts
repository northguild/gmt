/**
 * New Year Inside Tagu's controls as state: the lunar year and the cursor day as typed, the
 * presets, the seed arguments and the permalink. `new-year-inside-tagu-read.ts` reads a state with
 * the library.
 *
 * No DOM. The WebMCP tool and the mount call the same functions.
 */
import {
  YEAR_PRESETS,
  type YearPreset,
} from "~/data/new-year-inside-tagu-presets";
import { typedText } from "./year-input";

export { YEAR_PRESETS } from "~/data/new-year-inside-tagu-presets";

export const CUSTOM_PRESET_ID = "custom";

// ---------------------------------------------------------------------------
// State and arguments
// ---------------------------------------------------------------------------

export interface YearState {
  /** The lunar year as typed: any integer is passed to the library, which judges it. */
  year: string;
  /** The cursor day counted from M01 1 of the year; a position, so the reading clamps it. */
  day: string;
}

export interface NewYearInsideTaguArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  year?: number | string;
  day?: number | string;
}

const FIRST_PRESET = YEAR_PRESETS[0]!;

export function presetState(preset: YearPreset): YearState {
  return { year: String(preset.year), day: String(preset.day) };
}

/** Whether the args seed anything. */
export function isSeeded(args: NewYearInsideTaguArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

/**
 * Seed arguments as controls. A year as text that is no integer is kept, so a link can carry what
 * it was copied from and the reading refuses it.
 */
export function readArgs(args: NewYearInsideTaguArgs): YearState {
  const named = YEAR_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? FIRST_PRESET);
  state.year = typedText(args.year, state.year);
  state.day = typedText(args.day, state.day);
  return state;
}

/** The preset the state matches, or `custom`. */
export function matchPreset(state: YearState): string {
  const hit = YEAR_PRESETS.find(
    (p) => String(p.year) === state.year && String(p.day) === state.day,
  );
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `{ preset }` alone while the state matches one, else the two values. */
export function permalinkOf(state: YearState): Record<string, unknown> {
  const preset = matchPreset(state);
  return preset === CUSTOM_PRESET_ID
    ? { year: state.year, day: state.day }
    : { preset };
}
