/**
 * Watat Year Map's controls as state: the first year of the window and the chosen year, as typed,
 * the presets, the seed arguments and the permalink. `watat-year-map.ts` reads the library.
 *
 * No DOM. The WebMCP tool and the mount call the same functions.
 */
import {
  TODAY_PRESET,
  WATAT_PRESETS,
  type WatatPreset,
} from "~/data/watat-year-map-presets";
import { fieldOf, todaysFields } from "./calendrical-calls";
import type { CalendricalLib } from "./calendrical-lib";
import { ROW_WIDTH, rowStart } from "./watat-year-map";
import { typedText } from "./year-input";

export { TODAY_PRESET, WATAT_PRESETS } from "~/data/watat-year-map-presets";

export const CUSTOM_PRESET_ID = "custom";

/** The rows before the chosen year's row in the window around today. */
const ROWS_BEFORE_TODAY = 4;

export interface WatatState {
  /** The first year of the window as typed; any integer is passed to the library, which judges it. */
  firstYear: string;
  /** The chosen year as typed. */
  chosen: string;
}

export interface WatatYearMapArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  firstYear?: number | string;
  year?: number | string;
}

const FIRST_PRESET = WATAT_PRESETS[0]!;

export const presetState = (preset: WatatPreset): WatatState => ({
  firstYear: String(preset.firstYear),
  chosen: String(preset.chosen),
});

/** The window around the lunar year `year`: it opens with that year chosen, a few rows down. */
export const aroundYear = (year: number): WatatState => ({
  firstYear: String(rowStart(year) - ROWS_BEFORE_TODAY * ROW_WIDTH),
  chosen: String(year),
});

/** Whether the args seed anything. */
export function isSeeded(args: WatatYearMapArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

/**
 * Seed arguments as controls. A year as text that is no integer is kept, so a link can carry what
 * it was copied from and the reading refuses it.
 */
export function readArgs(args: WatatYearMapArgs): WatatState {
  const named = WATAT_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? FIRST_PRESET);
  state.firstYear = typedText(args.firstYear, state.firstYear);
  state.chosen = typedText(args.year, state.chosen);
  return state;
}

const literalPreset = (state: WatatState): WatatPreset | undefined =>
  WATAT_PRESETS.find(
    (p) =>
      String(p.firstYear) === state.firstYear &&
      String(p.chosen) === state.chosen,
  );

/** The preset the state matches, or `custom`; `today` is the window around today, once the library has said which. */
export function matchPreset(
  state: WatatState,
  today: WatatState | null,
): string {
  const hit = literalPreset(state);
  if (hit) return hit.id;
  const around =
    today?.firstYear === state.firstYear && today.chosen === state.chosen;
  return around ? TODAY_PRESET.id : CUSTOM_PRESET_ID;
}

/**
 * The permalink payload: `{ preset }` alone while the state matches a literal one, else the two
 * values. The window around today is written as its years, so the link reads the same tomorrow.
 */
export function permalinkOf(state: WatatState): Record<string, unknown> {
  const hit = literalPreset(state);
  return hit
    ? { preset: hit.id }
    : { firstYear: state.firstYear, year: state.chosen };
}

/** The window around the reader's lunar year; `null` when today is outside the range the library reads. */
export function todayState(
  lib: Pick<CalendricalLib, "adapters">,
): WatatState | null {
  const fields = todaysFields(lib.adapters.burmese);
  if (fields === null) return null;
  const year = Number(fieldOf(fields, "year"));
  return Number.isInteger(year) ? aroundYear(year) : null;
}
