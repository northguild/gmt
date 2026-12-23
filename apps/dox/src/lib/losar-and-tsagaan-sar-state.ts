/**
 * The controls of the Losar and Tsagaan Sar tool: the first year of the years shown, as typed,
 * and the chosen year. A link holds a preset's id, or the chosen year, with the first year only
 * when it is not the one the chosen year opens on. Years are written as text, so a year outside
 * the numbers a link keeps still arrives.
 */
import {
  LOSAR_PRESETS,
  type LosarPreset,
} from "~/data/losar-and-tsagaan-sar-presets";
import { INTEGER, integerText, typedText, yearNumber } from "./year-input";
import { WINDOW, windowOf } from "./losar-and-tsagaan-sar";
import type { LunarPair } from "./lunar-calendars";

export interface LosarArgs {
  preset?: string;
  year?: number | string;
  from?: number | string;
}

export interface LosarState {
  from: string;
  year: number;
}

const FIRST: LosarPreset = LOSAR_PRESETS[0];

export function isSeeded(args: LosarArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

/** `state` with `year` chosen: the window moves only when it does not hold the year. */
export function withYear(
  state: LosarState,
  year: number,
  pair: LunarPair,
): LosarState {
  const from = yearNumber(state.from);
  const held = year >= from && year < from + WINDOW;
  return { from: held ? state.from : String(windowOf(pair, year)), year };
}

/** `state` with the window typed or dragged to `from`; the chosen year stays inside it. */
export function withFrom(state: LosarState, from: string): LosarState {
  const first = yearNumber(from);
  const year = Number.isNaN(first)
    ? state.year
    : Math.min(first + WINDOW - 1, Math.max(first, state.year));
  return { from, year };
}

export function readArgs(args: LosarArgs, pair: LunarPair): LosarState {
  const named = LOSAR_PRESETS.find((p) => p.id === args.preset) ?? FIRST;
  const typed = integerText(args.year);
  const year = typed === null ? named.year : Number(typed);
  if (args.from !== undefined) {
    return { from: typedText(args.from, String(args.from)), year };
  }
  // Year text that is no integer is kept where the tool refuses it.
  if (typed === null && typeof args.year === "string" && args.year !== "") {
    return { from: args.year, year };
  }
  return { from: String(windowOf(pair, year)), year };
}

/** The preset whose chosen year and window these are. */
export function matchPreset(
  state: LosarState,
  pair: LunarPair,
): LosarPreset | undefined {
  return LOSAR_PRESETS.find(
    (p) =>
      p.year === state.year && state.from === String(windowOf(pair, p.year)),
  );
}

export function permalinkOf(
  state: LosarState,
  pair: LunarPair,
): Record<string, unknown> {
  const preset = matchPreset(state, pair);
  if (preset) return { preset: preset.id };
  const year = String(state.year);
  const standard =
    INTEGER.test(state.from) &&
    state.from === String(windowOf(pair, state.year));
  return standard ? { year } : { from: state.from, year };
}
