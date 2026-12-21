/**
 * The Twin Birthdays Finder's controls as state: the year as typed, the weekend, the locale, the
 * presets, the seed arguments and the permalink. `twin-birthdays-finder-read.ts` reads a state
 * with the library.
 *
 * No DOM. The WebMCP tool and the mount call the same functions.
 */
import {
  TWIN_PRESETS,
  type TwinPreset,
} from "~/data/twin-birthdays-finder-presets";
import { normaliseWeekend, weekendNames } from "./holiday-rule-builder";
import { integerText } from "./year-input";

export { TWIN_PRESETS } from "~/data/twin-birthdays-finder-presets";

export const CUSTOM_PRESET_ID = "custom";

/** The weekends the tool offers, as the permalink writes them. */
export const WEEKEND_VALUES: readonly string[] = ["6,7", "5,6", "7"];

/** A weekend as the words the select shows: `Sat, Sun`. */
export const weekendWords = (value: string): string =>
  weekendNames(weekendDays(value));

/** A weekend value as ISO weekday numbers; text that is no weekend of the tool's is the first one. */
export function weekendDays(value: string): number[] {
  const days = normaliseWeekend(value.split(",").map(Number));
  return days.length === 0 ? weekendDays(WEEKEND_VALUES[0]!) : days;
}

/** The weekend as the select's value: the offered text it equals, else the first. */
export function weekendValue(value: string | undefined): string {
  const text = normaliseWeekend((value ?? "").split(",").map(Number)).join(",");
  return WEEKEND_VALUES.includes(text) ? text : WEEKEND_VALUES[0]!;
}

// ---------------------------------------------------------------------------
// State and arguments
// ---------------------------------------------------------------------------

export interface TwinState {
  /** The text typed: any integer is passed to the library, which judges it. */
  year: string;
  /** One of `WEEKEND_VALUES`. */
  weekend: string;
  locale: string;
}

export interface TwinBirthdaysFinderArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  year?: number | string;
  weekend?: string;
  locale?: string;
}

const FIRST_PRESET = TWIN_PRESETS[0]!;

export function presetState(preset: TwinPreset): TwinState {
  return {
    year: String(preset.year),
    weekend: preset.weekend,
    locale: preset.locale,
  };
}

/** Whether the args seed anything. */
export function isSeeded(args: TwinBirthdaysFinderArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

/**
 * Seed arguments as controls. A year as text that is no integer is kept, so a link can carry
 * what it was copied from and the reading refuses it.
 */
export function readArgs(args: TwinBirthdaysFinderArgs): TwinState {
  const named = TWIN_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? FIRST_PRESET);
  const integer = integerText(args.year);
  if (integer !== null) state.year = integer;
  else if (typeof args.year === "string" && args.year.trim() !== "") {
    state.year = args.year;
  }
  if (args.weekend !== undefined && args.weekend !== "") {
    state.weekend = weekendValue(args.weekend);
  }
  if (args.locale !== undefined && args.locale !== "") {
    state.locale = args.locale;
  }
  return state;
}

/** The preset the state matches, or `custom`. */
export function matchPreset(state: TwinState): string {
  const hit = TWIN_PRESETS.find(
    (p) =>
      String(p.year) === state.year &&
      p.weekend === state.weekend &&
      p.locale === state.locale,
  );
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `{ preset }` alone while the state matches one, else the values. */
export function permalinkOf(state: TwinState): Record<string, unknown> {
  const preset = matchPreset(state);
  return preset === CUSTOM_PRESET_ID
    ? { year: state.year, weekend: state.weekend, locale: state.locale }
    : { preset };
}

/** The locale options: the presets' locales first. */
export const PRESET_LOCALES: readonly string[] = [
  ...new Set(TWIN_PRESETS.map((p) => p.locale)),
];
