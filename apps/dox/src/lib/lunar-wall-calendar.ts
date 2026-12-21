/**
 * Pure facts for the Lunar Wall Calendar.
 *
 * One ISO date, kept as typed, is a month page with the date selected. The library names the
 * month's length (`getDaysInMonth`), steps to each day (`addDate`) and places the first on its
 * weekday; each day is read in both calendars by the lunar readers. The tool holds no month
 * length, no leap rule and no lunar table: a day's lunar date is the library's answer, and a day
 * the two calendars read differently is found by comparing those answers.
 *
 * No DOM. The grid, the plates, the status sentences, the page tool and the printed calls all
 * read the `WallMonth` that `wallMonth` returns, so what they say cannot disagree. Both calendars
 * are always read; the `compare` switch only changes what is drawn and printed. A day is read
 * once: `wallMonth` keeps each day's printed calls, and `callsOf` picks from them, so moving the
 * selected day inside a month reads nothing.
 */
import {
  WALL_PRESETS,
  type WallPreset,
} from "~/data/lunar-wall-calendar-presets";
import { monthWeeks } from "./month-weeks";
import { lunarRow, sinceNote, type LunarPair } from "./lunar-calendars";
import type { LunarLib } from "./lunar-lib";
import { literal } from "./literal";
import { lunarReader, type LunarFields } from "./lunar-reader";
import { encodeWidgetPermalink } from "./widget-permalink";
import { yearNumber } from "./year-input";

export type { LunarFields };

export const CUSTOM_PRESET_ID = "custom";
/** The locale the month's name is written in: regionless, so no region is chosen. */
const TEXT_LOCALE = "en";
/** The lunar days the page marks: the new moon, and the day near the full moon. */
const NEW_MOON_DAY = 1;
const FULL_MOON_DAY = 15;

// ---------------------------------------------------------------------------
// State and arguments
// ---------------------------------------------------------------------------

export interface WallState {
  /** As typed: the library judges it. Its month is the page and its day is the selected day. */
  date: string;
  /** Whether the second calendar's date is drawn. */
  compare: boolean;
}

export interface LunarWallCalendarArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  date?: string;
  /** `true`, or `"yes"` from a permalink. */
  compare?: boolean | string;
}

const THIS_MONTH = WALL_PRESETS[0];

/** The date a preset opens on: the reader's own day for `null`. */
const dateOf = (preset: WallPreset, today: string): string =>
  preset.date ?? today;

export function presetState(preset: WallPreset, today: string): WallState {
  return { date: dateOf(preset, today), compare: false };
}

/** Whether the args seed anything. */
export function isSeeded(args: LunarWallCalendarArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

const isOn = (compare: LunarWallCalendarArgs["compare"]): boolean =>
  compare === true || compare === "yes";

/** Seed arguments as controls: a given date wins over the preset, which wins over this month. */
export function readArgs(
  args: LunarWallCalendarArgs,
  today: string,
): WallState {
  const named = WALL_PRESETS.find((p) => p.id === args.preset);
  const base = presetState(named ?? THIS_MONTH, today);
  const typed = typeof args.date === "string" ? args.date.trim() : "";
  return {
    date: typed === "" ? base.date : typed,
    compare: isOn(args.compare),
  };
}

/** The preset the date matches, or `custom`. The reader's own day is "this month" first. */
export function matchPreset(state: WallState, today: string): string {
  const hit = WALL_PRESETS.find((p) => dateOf(p, today) === state.date);
  return hit === undefined ? CUSTOM_PRESET_ID : hit.id;
}

/** The permalink payload: `{ preset }` while the date matches one, else the date as typed. */
export function permalinkOf(
  state: WallState,
  today: string,
): Record<string, unknown> {
  const preset = matchPreset(state, today);
  const base = preset === CUSTOM_PRESET_ID ? { date: state.date } : { preset };
  return state.compare ? { ...base, compare: "yes" } : base;
}

/** The permalink of a state, for the page tool's `link`. */
export const linkOf = (state: WallState, today: string): string =>
  encodeWidgetPermalink("lunar-wall-calendar", permalinkOf(state, today));

// ---------------------------------------------------------------------------
// One month
// ---------------------------------------------------------------------------

export interface WallDay {
  iso: string;
  /** The day of the ISO month. */
  solar: number;
  /** Each calendar's reading, in the pair's order; `null` where the library gave none. */
  lunar: readonly (LunarFields | null)[];
  /** Both calendars read the day and they disagree on its month code or its day. */
  differs: boolean;
  /** The first calendar's lunar day 1 (the new moon) and day 15 (near the full moon). */
  first: boolean;
  middle: boolean;
  /** The calls each calendar's reading printed, in the pair's order. */
  calls: readonly (readonly string[])[];
}

export interface WallMonth {
  /** `February 2030`, or the ISO month where the library writes none. */
  title: string;
  /** Six rows of seven ISO dates, Monday first, `null` where the page has no day. */
  weeks: readonly (readonly (string | null)[])[];
  days: readonly WallDay[];
  /** The day chosen: `date`, which is always one of `days`. */
  selected: WallDay;
  differing: number;
  /** The registry's line for a calendar with no rule yet for this year; `null` for none. */
  note: string | null;
  /** The calls that placed the month: its length, its first day and that day's weekday. */
  setup: readonly string[];
}

const stepCall = (date: string, days: number, result: string): string =>
  `addDate(${literal(date)}, { days: ${days} }); // ${literal(result)}`;

/** The first reading of a day with the lunar fields compared; `null` for a calendar it lacks. */
function differsIn(lunar: readonly (LunarFields | null)[]): boolean {
  const [a, b] = lunar;
  if (!a || !b) return false;
  return a.monthCode !== b.monthCode || a.day !== b.day;
}

/** The dates of the month the library places, as `[iso, day of month]`, from the first. */
function monthDates(
  lib: LunarLib,
  date: string,
  day: number,
  length: number,
): { iso: string; solar: number }[] {
  const dates: { iso: string; solar: number }[] = [];
  for (let solar = 1; solar <= length; solar += 1) {
    const iso =
      solar === day ? date : lib.calendar.addDate(date, { days: solar - day });
    // A day outside the library's range has no date: the page simply holds fewer days.
    if (iso !== "") dates.push({ iso, solar });
  }
  return dates;
}

/**
 * The model of the month holding `date`, or `null` where the library refuses the date or gives
 * no length for its month. At the ends of the library's range the days it cannot place are left
 * off the page. At most two reads per day, and none for a day outside the range.
 */
export function wallMonth(
  lib: LunarLib,
  pair: LunarPair,
  date: string,
): WallMonth | null {
  const { calendar } = lib;
  if (!calendar.isValidDate(date)) return null;
  const day = yearNumber(calendar.parseDayFromCalendarDate(date));
  const length = calendar.getDaysInMonth(date);
  if (!Number.isInteger(day) || typeof length !== "number") return null;
  const dates = monthDates(lib, date, day, length);
  const first = dates[0];
  if (first === undefined) return null;
  const weekday = calendar.parseDayOfWeekFromDate(first.iso);
  if (typeof weekday !== "number") return null;

  const setup = [
    `getDaysInMonth(${literal(date)}); // ${length}`,
    ...(first.iso === date
      ? []
      : [stepCall(date, first.solar - day, first.iso)]),
    `parseDayOfWeekFromDate(${literal(first.iso)}); // ${weekday}`,
  ];
  const readers = pair.map((id) => lunarReader(lib, id));
  const days = dates.map(({ iso, solar }): WallDay => {
    const calls = readers.map((): string[] => []);
    const lunar = readers.map((reader, i) => reader.fieldsOf(iso, calls[i]!));
    const primary = lunar[0];
    return {
      iso,
      solar,
      lunar,
      differs: differsIn(lunar),
      first: primary?.day === NEW_MOON_DAY,
      middle: primary?.day === FULL_MOON_DAY,
      calls,
    };
  });
  const selected = days.find((d) => d.iso === date);
  if (selected === undefined) return null;

  const title =
    calendar.formatDate(first.iso, TEXT_LOCALE, {
      month: "long",
      year: "numeric",
    }) || first.iso.slice(0, first.iso.lastIndexOf("-"));
  const year = yearNumber(calendar.parseYearFromCalendarDate(date));
  return {
    title,
    weeks: monthWeeks(
      days.map((d) => d.iso),
      weekday,
    ),
    days,
    selected,
    differing: days.filter((d) => d.differs).length,
    note: Number.isInteger(year) ? sinceNote(pair, year) : null,
    setup,
  };
}

// ---------------------------------------------------------------------------
// The calls
// ---------------------------------------------------------------------------

/** The call lines one reading prints: a system calendar converts and reads three fields. */
const LINES_PER_READ = { system: 4, calendrical: 1 } as const;
/** The dates a calendar prints for: the first day, the selected day, and lunar days 1 and 15. */
const READ_DATES = 2 + 2 * 2;
/** The setup lines: the month's length, its first day and that day's weekday. */
const SETUP_LINES = 3;

/** The most call lines a month prints, with both calendars shown. */
export const maxCallLines = (pair: LunarPair): number =>
  SETUP_LINES +
  pair.reduce(
    (sum, id) => sum + 1 + READ_DATES * LINES_PER_READ[lunarRow(id).source],
    0,
  );

/**
 * The calls the page prints: the setup, then for each calendar shown the reads of the month's
 * first day, the selected day and every day it calls 1 or 15. A day is printed once.
 */
export function callsOf(
  month: WallMonth,
  pair: LunarPair,
  selected: string,
  compare: boolean,
): string[] {
  const shown = compare ? pair : pair.slice(0, 1);
  const lines = [...month.setup];
  shown.forEach((id, i) => {
    lines.push(`// ${lunarRow(id).label}`);
    for (const d of month.days) {
      const day = d.lunar[i]?.day;
      const wanted =
        d === month.days[0] ||
        d.iso === selected ||
        day === NEW_MOON_DAY ||
        day === FULL_MOON_DAY;
      if (wanted) lines.push(...d.calls[i]!);
    }
  });
  return lines;
}
