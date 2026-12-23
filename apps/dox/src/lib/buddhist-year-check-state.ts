/**
 * Buddhist Year Check's controls as state: one ISO date as typed; the presets, the seed arguments
 * and the permalink. No DOM. The mount and the WebMCP tool call the same functions.
 */
import {
  BUDDHIST_YEAR_PRESETS,
  type BuddhistYearPreset,
} from "~/data/buddhist-year-check-presets";
import { readersDate } from "./year-input";

export const CUSTOM_PRESET_ID = "custom";

export interface BuddhistYearArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  date?: string;
}

export interface BuddhistYearState {
  date: string;
}

export const presetState = (preset: BuddhistYearPreset): BuddhistYearState => ({
  date: preset.date,
});

/** Whether the args seed anything. */
export function isSeeded(args: BuddhistYearArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

/** Seed arguments as controls: today when nothing is given. A cleared date stays cleared. */
export function readArgs(args: BuddhistYearArgs): BuddhistYearState {
  const named = BUDDHIST_YEAR_PRESETS.find((p) => p.id === args.preset);
  if (typeof args.date === "string") return { date: args.date.trim() };
  return named === undefined ? { date: readersDate() } : presetState(named);
}

const literalPreset = (
  state: BuddhistYearState,
): BuddhistYearPreset | undefined =>
  BUDDHIST_YEAR_PRESETS.find((p) => p.date === state.date);

/** The preset the state matches, or `custom`. */
export const matchPreset = (state: BuddhistYearState): string =>
  literalPreset(state)?.id ?? CUSTOM_PRESET_ID;

/** The permalink payload: `{ preset }` alone while the date is one, else `{ date }`. */
export function permalinkOf(state: BuddhistYearState): Record<string, unknown> {
  const hit = literalPreset(state);
  return hit === undefined ? { date: state.date } : { preset: hit.id };
}
