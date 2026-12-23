/**
 * Skipped and Repeated Days' controls as state: the calendar, the year as typed, the month code and
 * the civil day of the month, the presets, the seed arguments and the permalink.
 * `skipped-and-repeated-days.ts` reads a state with the library.
 *
 * No DOM. The WebMCP tool and the mount call the same functions.
 */
import {
  SKIP_PRESETS,
  type SkipPreset,
} from "~/data/skipped-and-repeated-days-presets";
import { PRINTED_DAY_IDS } from "./printed-days";
import type { DayInput } from "./skipped-and-repeated-days";
import { typedText } from "./year-input";

export { SKIP_PRESETS } from "~/data/skipped-and-repeated-days-presets";

export const CUSTOM_PRESET_ID = "custom";

export interface SkippedAndRepeatedDaysArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  calendar?: string;
  year?: number | string;
  month?: string;
  day?: number | string;
}

/** The state a preset opens on. */
export const presetState = ({ input }: SkipPreset): DayInput => ({
  calendar: input.calendar,
  year: String(input.year),
  month: input.month,
  day: String(input.day),
});

/** Whether the args seed anything. */
export const isSeeded = (args: SkippedAndRepeatedDaysArgs): boolean =>
  Object.values(args).some((v) => v !== undefined && v !== "");

/**
 * Seed arguments as controls. Text that is no integer is kept, so a link can carry what it was
 * copied from and the reading refuses it.
 */
export function readArgs(args: SkippedAndRepeatedDaysArgs): DayInput {
  const named = SKIP_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? SKIP_PRESETS[0]!);
  state.calendar =
    PRINTED_DAY_IDS.find((id) => id === args.calendar) ?? state.calendar;
  state.year = typedText(args.year, state.year);
  if (typeof args.month === "string" && args.month !== "") {
    state.month = args.month.trim().toUpperCase();
  }
  state.day = typedText(args.day, state.day);
  return state;
}

/** The preset the state matches, or `custom`. */
export function matchPreset(state: DayInput): string {
  const hit = SKIP_PRESETS.find((p) => {
    const made = presetState(p);
    return (
      made.calendar === state.calendar &&
      made.year === state.year &&
      made.month === state.month &&
      made.day === state.day
    );
  });
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `{ preset }` alone while the state matches one, else the four values. */
export function permalinkOf(state: DayInput): Record<string, unknown> {
  const preset = matchPreset(state);
  return preset === CUSTOM_PRESET_ID ? { ...state } : { preset };
}
