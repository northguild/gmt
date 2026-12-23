/**
 * Pure facts for the Rokuyō Calendar.
 *
 * One ISO date, kept as typed, is a month with the date picked. `isoMonth` places the month and
 * each day is read by `readDay`, so the grid, the step figure, the plates, the page tool and the
 * printed calls all read one reading and cannot disagree. This holds no month length, no lunar
 * table and no rule for the names. No DOM.
 */
import { ROKUYO_PRESETS } from "~/data/rokuyo-calendar-presets";
import { isoMonth, SETUP_LINES } from "./iso-month";
import type { JapaneseLib } from "./japanese-lib";
import {
  callsOf,
  readDay,
  RESOLUTIONS,
  type DayReading,
} from "./japanese-reader";
import type { MonthWeeks } from "./month-weeks";
import { encodeWidgetPermalink } from "./widget-permalink";

export const CUSTOM_PRESET_ID = "custom";

export interface RokuyoState {
  /** As typed: the library judges it. Its month is the page and its day is the picked day. */
  date: string;
}

export interface RokuyoCalendarArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  date?: string;
}

type Preset = (typeof ROKUYO_PRESETS)[number];

/** The date a preset opens on: the reader's own day where it names none. */
export const presetDate = (preset: Preset, today: string): string =>
  "date" in preset ? preset.date : today;

/** Whether the args seed anything. */
export const isSeeded = (args: RokuyoCalendarArgs): boolean =>
  args.preset !== undefined || args.date !== undefined;

/** Seed arguments as state: a given date wins over the preset, which wins over today. */
export function readArgs(args: RokuyoCalendarArgs, today: string): RokuyoState {
  if (typeof args.date === "string") return { date: args.date.trim() };
  const named = ROKUYO_PRESETS.find((p) => p.id === args.preset);
  return { date: named === undefined ? today : presetDate(named, today) };
}

/** The preset the date matches, or `custom`. The reader's own day is "this month" first. */
export function matchPreset(state: RokuyoState, today: string): string {
  const hit = ROKUYO_PRESETS.find((p) => presetDate(p, today) === state.date);
  return hit === undefined ? CUSTOM_PRESET_ID : hit.id;
}

/** The permalink payload: `{ preset }` while the date matches one, else the date as typed. */
export function permalinkOf(
  state: RokuyoState,
  today: string,
): Record<string, unknown> {
  const preset = matchPreset(state, today);
  return preset === CUSTOM_PRESET_ID ? { date: state.date } : { preset };
}

/** The permalink of a state, for the page tool's `link`. */
export const linkOf = (state: RokuyoState, today: string): string =>
  encodeWidgetPermalink("rokuyo-calendar", permalinkOf(state, today));

export interface RokuyoMonthDay {
  iso: string;
  /** The day of the ISO month. */
  solar: number;
  /** The day as words: `Monday 27 February 2017`. */
  spoken: string;
  reading: DayReading;
}

export interface RokuyoMonth {
  title: string;
  /** Six rows of seven ISO dates, Monday first, `null` where the page has no day. */
  weeks: MonthWeeks;
  days: readonly RokuyoMonthDay[];
  /** The calls that placed the month. */
  setup: readonly string[];
}

/** The month holding `date`, every day read; `null` where the text is no ISO date. */
export function rokuyoMonth(
  lib: JapaneseLib,
  date: string,
): RokuyoMonth | null {
  const month = isoMonth(lib.calendar, date);
  if (month === null) return null;
  return {
    title: month.title,
    weeks: month.weeks,
    setup: month.setup,
    days: month.dates.map(({ iso, solar }) => ({
      iso,
      solar,
      spoken: `${lib.calendar.formatDate(iso, "en", { weekday: "long" })} ${solar} ${month.title}`,
      reading: readDay(lib, iso),
    })),
  };
}

/** The setup lines and the picked day's calls, a line a resolution and function. */
export const maxCallLines = SETUP_LINES + 2 * RESOLUTIONS.length;

export function callLines(
  month: RokuyoMonth | null,
  reading: DayReading,
): string[] {
  return month === null ? [] : [...month.setup, ...callsOf(reading)];
}
