/**
 * Pure helpers for the Lunar Birthday: its state, the arguments a link or the chat can seed, the
 * preset the controls match, the permalink and the locale options. The model is in
 * `lunar-birthday-model.ts`, and how each calendar is reached in `lunar-birthday-paths.ts`.
 *
 * The reader gives an ISO birth date, the lunisolar calendar the birthday is kept in, a first
 * year and a locale. Nothing here reads the library, and no DOM.
 */
import { localeList } from "./curated-timezones";
import {
  BIRTHDAY_PRESETS,
  type BirthdayPreset,
} from "~/data/lunar-birthday-presets";
import { LUNAR_CALENDARS, type LunarCalendarId } from "./lunar-calendars";
import { integerText, readersYear } from "./year-input";

export { BIRTHDAY_PRESETS } from "~/data/lunar-birthday-presets";

export const CUSTOM_PRESET_ID = "custom";

// ---------------------------------------------------------------------------
// State and arguments
// ---------------------------------------------------------------------------

export interface BirthdayState {
  /** The text typed: anything is passed to the library, which judges it. */
  birth: string;
  calendar: LunarCalendarId;
  /** The first of the eight years, as typed. */
  year: string;
  locale: string;
}

export function presetState(
  preset: BirthdayPreset,
  thisYear: number = readersYear(),
): BirthdayState {
  return {
    birth: preset.birth,
    calendar: preset.calendar,
    year: String(preset.year ?? thisYear),
    locale: preset.locale,
  };
}

export interface LunarBirthdayArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  birth?: string;
  calendar?: string;
  year?: number | string;
  locale?: string;
}

/** Whether the args seed anything. */
export function isSeeded(args: LunarBirthdayArgs): boolean {
  return Object.values(args).some((v) => v !== undefined);
}

function isLunarCalendar(value: unknown): value is LunarCalendarId {
  return LUNAR_CALENDARS.some((c) => c.id === value);
}

/**
 * Seed arguments as controls. A birth date is kept as typed, so a link can carry a cleared field
 * or a date the library refuses; a year that is not an integer keeps its text; a calendar that is
 * not one of the calendars falls back to the preset's.
 */
export function readArgs(
  args: LunarBirthdayArgs,
  thisYear: number = readersYear(),
): BirthdayState {
  const named = BIRTHDAY_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? BIRTHDAY_PRESETS[0]!, thisYear);
  if (args.birth !== undefined) state.birth = args.birth;
  if (isLunarCalendar(args.calendar)) state.calendar = args.calendar;
  const year = integerText(args.year);
  if (year !== null) state.year = year;
  else if (typeof args.year === "string" && args.year.trim() !== "") {
    state.year = args.year;
  }
  if (args.locale !== undefined && args.locale !== "")
    state.locale = args.locale;
  return state;
}

/** The preset the four controls match, or `custom`. */
export function matchPreset(
  state: BirthdayState,
  thisYear: number = readersYear(),
): string {
  const hit = BIRTHDAY_PRESETS.find((p) => {
    const want = presetState(p, thisYear);
    return (
      want.birth === state.birth &&
      want.calendar === state.calendar &&
      want.year === state.year &&
      want.locale === state.locale
    );
  });
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `{ preset }` alone while the state matches one, else the four values. */
export function permalinkOf(
  state: BirthdayState,
  thisYear: number = readersYear(),
): Record<string, unknown> {
  const preset = matchPreset(state, thisYear);
  if (preset !== CUSTOM_PRESET_ID) return { preset };
  return {
    birth: state.birth,
    calendar: state.calendar,
    year: state.year,
    locale: state.locale,
  };
}

/** The locale options: the presets' regionless locales, then the converter list, then the state's. */
export function localeOptions(current: string): string[] {
  return localeList(
    current,
    BIRTHDAY_PRESETS.map((p) => p.locale),
  );
}
