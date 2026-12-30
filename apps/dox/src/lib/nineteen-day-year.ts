/**
 * The Nineteen-Day Year's controls as state: the year and day as typed, the presets, the seed
 * arguments and the permalink. `nineteen-day-year-read.ts` reads a state with the library.
 *
 * No DOM. The WebMCP tool and the mount call the same functions.
 */
import { BAHAI_RANGE } from "~/data/calendar-ranges";
import {
  YEAR_PRESETS,
  type YearPreset,
} from "~/data/nineteen-day-year-presets";
import { integerText } from "./year-input";

export { YEAR_PRESETS } from "~/data/nineteen-day-year-presets";

export const CUSTOM_PRESET_ID = "custom";
/** Days the keyboard moves a day slider by Page Up and Page Down: one row. */
export const ROW_STEP = BAHAI_RANGE.longestMonth;

// ---------------------------------------------------------------------------
// State and arguments
// ---------------------------------------------------------------------------

export interface YearState {
  /** The text typed: any integer is passed to the library, which judges it. */
  year: string;
  /** The day of the year as typed, counted from 1: the reading refuses one outside the year. */
  day: string;
  locale: string;
}

export interface NineteenDayYearArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  year?: number | string;
  day?: number | string;
  locale?: string;
}

const FIRST_PRESET = YEAR_PRESETS[0]!;

export function presetState(preset: YearPreset): YearState {
  return {
    year: String(preset.year),
    day: String(preset.day),
    locale: preset.locale,
  };
}

/** Whether the args seed anything. */
export function isSeeded(args: NineteenDayYearArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

/**
 * Seed arguments as controls. A year or day as text that is no integer is kept, so a link can
 * carry what it was copied from and the reading refuses it.
 */
export function readArgs(args: NineteenDayYearArgs): YearState {
  const named = YEAR_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? FIRST_PRESET);
  const year = typedText(args.year);
  if (year !== null) state.year = year;
  const day = typedText(args.day);
  if (day !== null) state.day = day;
  if (args.locale !== undefined && args.locale !== "") {
    state.locale = args.locale;
  }
  return state;
}

/** A seed as the text the field holds: an integer as itself, other non-empty text as typed, else `null`. */
function typedText(value: unknown): string | null {
  const integer = integerText(value);
  if (integer !== null) return integer;
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

/** The preset the state matches, or `custom`. */
export function matchPreset(state: YearState): string {
  const hit = YEAR_PRESETS.find(
    (p) =>
      String(p.year) === state.year &&
      String(p.day) === state.day &&
      p.locale === state.locale,
  );
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `{ preset }` alone while the state matches one, else the three values. */
export function permalinkOf(state: YearState): Record<string, unknown> {
  const preset = matchPreset(state);
  return preset === CUSTOM_PRESET_ID
    ? { year: state.year, day: state.day, locale: state.locale }
    : { preset };
}

/** The locale options: the presets' locales first. */
export const PRESET_LOCALES: readonly string[] = [
  ...new Set(YEAR_PRESETS.map((p) => p.locale)),
];
