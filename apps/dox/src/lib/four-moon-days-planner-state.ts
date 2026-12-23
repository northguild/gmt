/**
 * Four Moon Days Planner's controls as state: the calendar and the lunar year as typed; the
 * presets, the seed arguments and the permalink. No DOM. The mount and the WebMCP tool call the
 * same functions.
 */
import {
  MOON_DAY_CALENDARS,
  MOON_DAY_PRESETS,
  type MoonDayCalendar,
  type MoonDayPreset,
} from "~/data/four-moon-days-planner-presets";
import { fieldOf, todaysFields } from "./calendrical-calls";
import type { CalendricalLib } from "./calendrical-lib";
import { typedText } from "./year-input";

export const CUSTOM_PRESET_ID = "custom";

export interface MoonDayArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  calendar?: string;
  year?: number | string;
}

/** The state before the library has said what today's lunar year is: `year` is `null`. */
export interface MoonDayInput {
  calendar: MoonDayCalendar;
  year: string | null;
}

const isCalendar = (value: unknown): value is MoonDayCalendar =>
  MOON_DAY_CALENDARS.some((c) => c.id === value);

export const presetState = (preset: MoonDayPreset): MoonDayInput => ({
  calendar: preset.calendar,
  year: String(preset.year),
});

/** Whether the args seed anything. */
export function isSeeded(args: MoonDayArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

/** Seed arguments as controls. A year as text that is no integer is kept and refused. */
export function readArgs(args: MoonDayArgs): MoonDayInput {
  const named = MOON_DAY_PRESETS.find((p) => p.id === args.preset);
  // With no preset: Khmer, the first by name. Never guessed from a language or a zone.
  const state: MoonDayInput =
    named === undefined
      ? { calendar: "khmer-lunar", year: null }
      : presetState(named);
  if (isCalendar(args.calendar)) state.calendar = args.calendar;
  // An empty string in a link is a box the reader cleared.
  if (args.year !== undefined) {
    state.year = args.year === "" ? "" : typedText(args.year, state.year ?? "");
  }
  return state;
}

/**
 * The state with its year filled: the lunar year the calendar reads today, or `""` where it has no
 * date for today.
 */
export function withYear(
  lib: CalendricalLib,
  state: MoonDayInput,
): MoonDayInput & { year: string } {
  return {
    calendar: state.calendar,
    year:
      state.year ??
      fieldOf(todaysFields(lib.adapters[state.calendar]) ?? [], "year"),
  };
}

const literalPreset = (state: MoonDayInput): MoonDayPreset | undefined =>
  MOON_DAY_PRESETS.find(
    (p) => p.calendar === state.calendar && String(p.year) === state.year,
  );

/** The preset the state matches, or `custom`. */
export const matchPreset = (state: MoonDayInput): string =>
  literalPreset(state)?.id ?? CUSTOM_PRESET_ID;

/** The permalink payload: `{ preset }` alone while the state matches one, else flat strings. */
export function permalinkOf(state: MoonDayInput): Record<string, unknown> {
  const hit = literalPreset(state);
  if (hit !== undefined) return { preset: hit.id };
  return state.year === null
    ? { calendar: state.calendar }
    : { calendar: state.calendar, year: state.year };
}
