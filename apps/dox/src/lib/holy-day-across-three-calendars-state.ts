/**
 * Holy Day Across Three Calendars' controls as state: the day, the ISO year and, for "Another
 * day", the month code and day as typed; the presets, the seed arguments and the permalink. No
 * DOM. The mount and the WebMCP tool call the same functions.
 */
import {
  HOLY_DAYS,
  HOLY_DAY_OF_MONTH,
  HOLY_DAY_PRESETS,
  HOLY_MONTH_CODES,
  OTHER_DAY,
  type HolyDayChoice,
  type HolyDayPreset,
} from "~/data/holy-day-across-three-calendars-presets";
import type { HolyInput } from "./holy-day-across-three-calendars";
import { readersYear, typedText } from "./year-input";

export const CUSTOM_PRESET_ID = "custom";

export interface HolyDayArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  day?: string;
  year?: number | string;
  monthCode?: string;
  dayOfMonth?: number | string;
}

const isChoice = (value: unknown): value is HolyDayChoice =>
  value === OTHER_DAY || HOLY_DAYS.some((d) => d.id === value);

/** The state with nothing chosen: Visakha in the reader's year. */
const firstState = (): HolyInput => ({
  day: "visakha",
  year: String(readersYear()),
  monthCode: HOLY_MONTH_CODES[0],
  dayOfMonth: String(HOLY_DAY_OF_MONTH),
});

export const presetState = (preset: HolyDayPreset): HolyInput => ({
  ...firstState(),
  day: preset.day,
  year: String(preset.year),
});

/** Whether the args seed anything. */
export function isSeeded(args: HolyDayArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

/** Seed arguments as controls. A year or day as text that is no integer is kept and refused. */
export function readArgs(args: HolyDayArgs): HolyInput {
  const named = HOLY_DAY_PRESETS.find((p) => p.id === args.preset);
  const state = named === undefined ? firstState() : presetState(named);
  if (isChoice(args.day)) state.day = args.day;
  // An empty string in a link is a box the reader cleared.
  state.year = args.year === "" ? "" : typedText(args.year, state.year);
  if (typeof args.monthCode === "string" && args.monthCode.trim() !== "") {
    state.monthCode = args.monthCode.trim().toUpperCase();
  }
  state.dayOfMonth =
    args.dayOfMonth === "" ? "" : typedText(args.dayOfMonth, state.dayOfMonth);
  return state;
}

const literalPreset = (state: HolyInput): HolyDayPreset | undefined =>
  HOLY_DAY_PRESETS.find(
    (p) => p.day === state.day && String(p.year) === state.year,
  );

/** The preset the state matches, or `custom`. */
export const matchPreset = (state: HolyInput): string =>
  literalPreset(state)?.id ?? CUSTOM_PRESET_ID;

/** The permalink payload: `{ preset }` alone while the state matches one, else flat strings. */
export function permalinkOf(state: HolyInput): Record<string, unknown> {
  const hit = literalPreset(state);
  if (hit !== undefined) return { preset: hit.id };
  const { day, year, monthCode, dayOfMonth } = state;
  return day === OTHER_DAY
    ? { day, year, monthCode, dayOfMonth }
    : { day, year };
}
