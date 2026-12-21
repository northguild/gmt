/**
 * Pure facts for Lunar Anniversary Dates.
 *
 * One lunar month code and day, kept as typed, become the ISO date they fall on in each of eight
 * consecutive lunar years, in two calendars. Every date is a reader's `dateOf`, and `""` (a year
 * without the day) is the answer "no date", not an error. The tool holds no month length, no
 * leap rule and no calendar: the readers and the registry hold them.
 *
 * The years are lunar years. A month 11 or 12 can fall in January of the next ISO year, so the
 * chart measures whole days from 1 January of the lunar year and its axis can pass 31 December.
 * The axis window is the earliest and latest offset of the month and day over every year the scan
 * read and both calendars, so it holds still while the first year moves.
 *
 * No DOM. The mount, the view and the page tool read the same `anniversary` model.
 */
import {
  ANNIVERSARY_PRESETS,
  type AnniversaryPreset,
} from "~/data/lunar-anniversary-dates-presets";
import { isoJan1 } from "./calendar-lag-ruler";
import { literal } from "./literal";
import { type LunarPair, sinceNote } from "./lunar-calendars";
import type { LunarLib } from "./lunar-lib";
import { lunarReader, printed, type LunarReader } from "./lunar-reader";
import type { KnownLunarYears } from "./lunar-scan";
import { typedText, readersYear, sliderRange, yearNumber } from "./year-input";
import { ROW_COUNT, yearSpan } from "./year-rows";

export { ANNIVERSARY_PRESETS } from "~/data/lunar-anniversary-dates-presets";

export const CUSTOM_PRESET_ID = "custom";
/** The slider's distance each side of the reader's year. */
export const FIRST_YEAR_SPAN = 50;
/** Days between two ticks on the axis. */
const TICK_EVERY = 10;
/** The locale the weekday and the tick dates are written in: regionless, so no region is chosen. */
const TEXT_LOCALE = "en";
/** The lines the calls frame reserves: a reading of the first year, its ticks and a next year. */
export const CALL_LINES = 24;
export type KnownYears = KnownLunarYears;

// ---------------------------------------------------------------------------
// State and arguments
// ---------------------------------------------------------------------------

export interface AnniversaryState {
  /** As typed: the library judges it. */
  monthCode: string;
  day: string;
  year: string;
}

export interface LunarAnniversaryDatesArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  monthCode?: string;
  day?: number | string;
  year?: number | string;
}

const DEFAULT_PRESET = ANNIVERSARY_PRESETS[0]!;

/** The year a preset opens on: the reader's own for `null`. */
const yearOf = (preset: AnniversaryPreset): string =>
  String(preset.year ?? readersYear());

export function presetState(preset: AnniversaryPreset): AnniversaryState {
  return {
    monthCode: preset.monthCode,
    day: String(preset.day),
    year: yearOf(preset),
  };
}

/** Whether the args seed anything. */
export function isSeeded(args: LunarAnniversaryDatesArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

/** Seed arguments as controls; whatever is not given comes from the named (or first) preset. */
export function readArgs(args: LunarAnniversaryDatesArgs): AnniversaryState {
  const named = ANNIVERSARY_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? DEFAULT_PRESET);
  return {
    monthCode: typedText(args.monthCode, state.monthCode).trim(),
    day: typedText(args.day, state.day),
    year: typedText(args.year, state.year),
  };
}

/** The preset the month, day and year match, or `custom`. */
export function matchPreset(state: AnniversaryState): string {
  const hit = ANNIVERSARY_PRESETS.find(
    (p) =>
      p.monthCode === state.monthCode &&
      String(p.day) === state.day &&
      yearOf(p) === state.year,
  );
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `{ preset }` while the state matches one, else every value as typed. */
export function permalinkOf(state: AnniversaryState): Record<string, unknown> {
  const preset = matchPreset(state);
  return preset === CUSTOM_PRESET_ID
    ? { monthCode: state.monthCode, day: state.day, year: state.year }
    : { preset };
}

/** The chosen first year as a number, or `null` when the text is no whole number. */
export function chosenYear(year: string): number | null {
  const n = yearNumber(year);
  return Number.isInteger(n) ? n : null;
}

/** The lunar years the scan reads: the slider's, and the seven the last first year reaches. */
export function scanYears(): { from: number; to: number } {
  const { min, max } = sliderRange(readersYear(), FIRST_YEAR_SPAN);
  return { from: min, to: max + ROW_COUNT - 1 };
}

// ---------------------------------------------------------------------------
// The model
// ---------------------------------------------------------------------------

export interface AnniversaryRow {
  year: number;
  /** One ISO date per calendar, `null` where the year lacks the day. */
  dates: readonly (string | null)[];
  /** Whole days from 1 January of the year to each date. */
  offsets: readonly (number | null)[];
  /** Whole days between the two dates; `null` unless both exist. */
  apart: number | null;
}

interface AnniversaryTick {
  offset: number;
  /** A date of the first year shown. */
  label: string;
}

export interface AnniversaryModel {
  rows: readonly AnniversaryRow[];
  /** The earliest and latest offset the month and day reach; wide enough for every row. */
  window: { from: number; to: number };
  ticks: readonly AnniversaryTick[];
  /** The first row's weekday for each calendar. */
  weekdays: readonly (string | null)[];
  /** For a calendar lacking the day in the first year: the next year it has it, else `null`. */
  next: readonly (number | null)[];
  /** The registry's line for a calendar with no rule yet for the first year, or `null`. */
  note: string | null;
  calls: readonly string[];
}

const diffDays = (
  lib: LunarLib,
  from: string,
  to: string,
  calls: string[] | null,
): number | null => {
  const days = lib.calendar.diffDate(from, to, "days");
  printed(calls, `diffDate(${literal(from)}, ${literal(to)}, "days")`, days);
  return typeof days === "number" ? days : null;
};

const weekdayOf = (
  lib: LunarLib,
  iso: string,
  calls: string[] | null,
): string | null => {
  const options = { weekday: "long" } as const;
  const text = lib.calendar.formatDate(iso, TEXT_LOCALE, options);
  printed(
    calls,
    `formatDate(${literal(iso)}, ${literal(TEXT_LOCALE)}, ${literal(options)})`,
    text,
  );
  return text === "" ? null : text;
};

/** One year's reading; `calls` collects what was asked, `null` prints nothing. */
function readRow(
  lib: LunarLib,
  readers: readonly LunarReader[],
  state: AnniversaryState,
  year: number,
  calls: string[] | null,
): AnniversaryRow {
  const day = yearNumber(state.day);
  const dates = readers.map(
    (r) => r.dateOf({ year, monthCode: state.monthCode, day }, calls) || null,
  );
  const jan1 = isoJan1(year);
  const offsets = dates.map((d) =>
    d === null ? null : diffDays(lib, jan1, d, calls),
  );
  const [a, b] = dates;
  const gap = a == null || b == null ? null : diffDays(lib, a, b, calls);
  return { year, dates, offsets, apart: gap === null ? null : Math.abs(gap) };
}

const windows = new WeakMap<
  KnownYears,
  { key: string; window: { from: number; to: number } | null }
>();

/**
 * The offsets the month and day reach over every year the scan read, in both calendars. Found
 * once for a month, a day and a scan: a step of the year slider reads it from the cache.
 */
function reach(
  lib: LunarLib,
  readers: readonly LunarReader[],
  state: AnniversaryState,
  known: KnownYears,
): { from: number; to: number } | null {
  const key = JSON.stringify([
    readers.map((r) => r.id),
    state.monthCode,
    state.day,
    known.size,
  ]);
  const kept = windows.get(known);
  if (kept?.key === key) return kept.window;
  let from: number | null = null;
  let to: number | null = null;
  const day = yearNumber(state.day);
  for (const year of known.keys()) {
    for (const reader of readers) {
      const iso = reader.dateOf(
        { year, monthCode: state.monthCode, day },
        null,
      );
      const offset =
        iso === "" ? null : diffDays(lib, isoJan1(year), iso, null);
      if (offset === null) continue;
      from = Math.min(from ?? offset, offset);
      to = Math.max(to ?? offset, offset);
    }
  }
  const window = from === null || to === null ? null : { from, to };
  windows.set(known, { key, window });
  return window;
}

/** The ticks, a date every ten days of the window, written as dates of the first year. */
function ticksOf(
  lib: LunarLib,
  first: number,
  window: { from: number; to: number },
  calls: string[],
): AnniversaryTick[] {
  const jan1 = isoJan1(first);
  const options = { month: "short", day: "numeric" } as const;
  const ticks: AnniversaryTick[] = [];
  for (let offset = window.from; offset <= window.to; offset += TICK_EVERY) {
    const iso = lib.calendar.addDate(jan1, { days: offset });
    printed(calls, `addDate(${literal(jan1)}, { days: ${offset} })`, iso);
    const label = lib.calendar.formatDate(iso, TEXT_LOCALE, options);
    printed(
      calls,
      `formatDate(${literal(iso)}, ${literal(TEXT_LOCALE)}, ${literal(options)})`,
      label,
    );
    ticks.push({ offset, label });
  }
  return ticks;
}

/** The first year after `first` the scan read in which the reader has the month and day. */
function nextYear(
  reader: LunarReader,
  state: AnniversaryState,
  first: number,
  known: KnownYears,
  calls: string[],
): number | null {
  const day = yearNumber(state.day);
  const years = [...known.keys()]
    .filter((y) => y > first)
    .sort((a, b) => a - b);
  for (const year of years) {
    const rows = known.get(year)?.[reader.id] ?? [];
    if (!rows.some((row) => row.code === state.monthCode)) continue;
    const iso = reader.dateOf({ year, monthCode: state.monthCode, day }, calls);
    if (iso !== "") return year;
  }
  return null;
}

/** The weekday names a plate's line can hold: seven consecutive days, each written by the library. */
export function weekdaySamples(lib: LunarLib): string[] {
  const jan1 = isoJan1(readersYear());
  const names = Array.from({ length: 7 }, (_, days) =>
    weekdayOf(lib, lib.calendar.addDate(jan1, { days }), null),
  );
  return [...new Set(names.filter((name) => name !== null))];
}

/** The registry's lines for the calendars with no rule yet for `year`. */
/**
 * The eight years from the chosen one, or `null` where the first year is no whole number. `known`
 * holds the months the scan read: it sets the window and finds the next year of a rare month.
 */
export function anniversary(
  lib: LunarLib,
  pair: LunarPair,
  known: KnownYears,
  state: AnniversaryState,
): AnniversaryModel | null {
  const first = chosenYear(state.year);
  if (first === null) return null;
  const readers = pair.map((id) => lunarReader(lib, id));
  const calls: string[] = [];
  const rows = yearSpan(first, ROW_COUNT, (year) =>
    readRow(lib, readers, state, year, year === first ? calls : null),
  );
  const offsets = rows.flatMap((r) => r.offsets.filter((o) => o !== null));
  const base = reach(lib, readers, state, known);
  const all = [...offsets, ...(base === null ? [] : [base.from, base.to])];
  const window =
    all.length === 0
      ? { from: 0, to: 0 }
      : { from: Math.min(...all), to: Math.max(...all) };
  const head = rows[0]!;
  const weekdays = head.dates.map((d) =>
    d === null ? null : weekdayOf(lib, d, calls),
  );
  const ticks = ticksOf(lib, first, window, calls);
  const next = head.dates.map((d, i) =>
    d === null ? nextYear(readers[i]!, state, first, known, calls) : null,
  );
  return {
    rows,
    window,
    ticks,
    weekdays,
    next,
    note: sinceNote(pair, first),
    calls,
  };
}
