/**
 * Pure facts for Lunar Calendars Compared.
 *
 * One ISO year, kept as typed, becomes the days of that year cut into two calendars' lunar
 * months. A lunar year starts in January or February, so an ISO year holds the end of one lunar
 * year and most of the next; `readYear` reads those, clips them to the ISO year with `runsIn` and
 * asks `compareRuns` where the two disagree. The tool holds no month length, no leap rule and no
 * New Year date: every one is the library's answer. A year before a calendar's own rule starts
 * carries the registry's line, and no difference is claimed for it.
 *
 * No DOM. The strip, the jump buttons, the lanes and the page tool all read the same model, so
 * what they say cannot disagree. `readYear` is the only place that clips; `scanCompared` fills
 * the cache of kinds for the strip's years.
 */
import {
  COMPARED_PRESETS,
  type ComparedPreset,
} from "~/data/lunar-calendars-compared-presets";
import { isoJan1 } from "./calendar-lag-ruler";
import { calendarRangeLineOfYear } from "./calendar-range";
import { calendricalRow } from "./calendrical-calendars";
import { literal } from "./literal";
import {
  type LunarCalendarId,
  lunarDaysNote,
  type LunarPair,
  lunarRow,
  lunarYearNote,
} from "./lunar-calendars";
import type { LunarLib } from "./lunar-lib";
import { printedDayAt } from "./lunar-printed-steps";
import { isLeapCode, lunarReader, type MonthRow } from "./lunar-reader";
import {
  compareRuns,
  runsIn,
  type DayAt,
  type Kinds,
  type KnownLunarYears,
  type MonthRun,
  type Stretch,
} from "./lunar-scan";
import { encodeWidgetPermalink } from "./widget-permalink";
import { integerText, readersYear, yearNumber } from "./year-input";

export const CUSTOM_PRESET_ID = "custom";
/** The slider's distance each side of the reader's year, and the strip's. */
export const STRIP_SPAN = 50;
/** The locale the weekday and the month names are written in: regionless, so no region is chosen. */
const TEXT_LOCALE = "en";

export type { Kinds, Stretch };

// ---------------------------------------------------------------------------
// State and arguments
// ---------------------------------------------------------------------------

export interface ComparedState {
  /** As typed: the library judges it. */
  year: string;
}

export interface LunarCalendarsComparedArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  year?: number | string;
}

const THIS_YEAR = COMPARED_PRESETS[0];

/** The year a preset opens on: the reader's own for `null`. */
const yearOf = (preset: ComparedPreset): string =>
  String(preset.year ?? readersYear());

export function presetState(preset: ComparedPreset): ComparedState {
  return { year: yearOf(preset) };
}

/** Whether the args seed anything. */
export function isSeeded(args: LunarCalendarsComparedArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

/** Seed arguments as the control: a given year wins over the preset, which wins over this year. */
export function readArgs(args: LunarCalendarsComparedArgs): ComparedState {
  if (args.year !== undefined) {
    return { year: integerText(args.year) ?? String(args.year) };
  }
  const named = COMPARED_PRESETS.find((p) => p.id === args.preset);
  return presetState(named ?? THIS_YEAR);
}

/** The preset the year matches, or `custom`. The reader's own year is "this year" first. */
export function matchPreset(state: ComparedState): string {
  const hit = COMPARED_PRESETS.find((p) => yearOf(p) === state.year);
  return hit === undefined ? CUSTOM_PRESET_ID : hit.id;
}

/** The permalink payload: `{ preset }` for the reader's own year, else the year as typed. */
export function permalinkOf(state: ComparedState): Record<string, unknown> {
  return matchPreset(state) === THIS_YEAR.id
    ? { preset: THIS_YEAR.id }
    : { year: state.year };
}

/** The permalink of a state, for the page tool's `link`. */
export const linkOf = (state: ComparedState): string =>
  encodeWidgetPermalink("lunar-calendars-compared", permalinkOf(state));

/** The chosen year as a number, or `null` when the text is no whole number. */
export function chosenYear(year: string): number | null {
  const n = yearNumber(year);
  return Number.isInteger(n) ? n : null;
}

// ---------------------------------------------------------------------------
// One year
// ---------------------------------------------------------------------------

/** A month on the ISO year: the library's row and where it falls, clipped. */
interface ClippedMonth {
  row: MonthRow;
  run: MonthRun;
}

export interface ComparedCalendar {
  id: LunarCalendarId;
  /** The ISO date of the New Year inside the year, or `null` where the library places none. */
  newYear: string | null;
  weekday: string | null;
  /** The leap month codes the year holds, in order. */
  leap: readonly string[];
  months: readonly ClippedMonth[];
}

/** An ISO month's first day: its name and where it falls on the year, in days from 1 January. */
interface IsoMonth {
  name: string;
  offset: number;
}

export interface ComparedYear {
  year: number;
  /** 1 January of the year and the days the year holds. */
  from: string;
  days: number;
  calendars: readonly ComparedCalendar[];
  stretches: readonly Stretch[];
  kinds: Kinds;
  /** The second calendar's New Year minus the first's, in days; `null` unless both have one. */
  daysApart: number | null;
  isoMonths: readonly IsoMonth[];
  /** The registry's line for a calendar that has no rule for this year; `null` for none. */
  note: string | null;
  calls: readonly string[];
}

/** The months the scan of kinds has read; `kinds` holds each year's answer once. */
export interface KnownYears {
  lunar: KnownLunarYears;
  kinds: Map<number, Kinds>;
  /** The printed day numbers read so far, by calendar and ISO date. */
  days: Map<LunarCalendarId, Map<string, number>>;
}

export const newKnown = (): KnownYears => ({
  lunar: new Map(),
  kinds: new Map(),
  days: new Map(),
});

const NO_KINDS: Kinds = { newYear: false, leap: false, month: false };

/** The whole days between two ISO dates, `null` where the library gives none. */
const diffCall = (lib: LunarLib, from: string, to: string): number | null =>
  lib.calendar.diffDate(from, to, "days") as number | null;

/** One calendar's rows of a lunar year, from the cache unless `calls` asks them printed. */
function rowsOf(
  lib: LunarLib,
  id: LunarCalendarId,
  lunarYear: number,
  known: KnownYears | null,
  calls: string[] | null,
): MonthRow[] {
  const cached = known?.lunar.get(lunarYear)?.[id];
  if (cached !== undefined && calls === null) return cached;
  const rows = lunarReader(lib, id).months(lunarYear, calls ?? []);
  if (known !== null) {
    const read = known.lunar.get(lunarYear) ?? {};
    read[id] = rows;
    known.lunar.set(lunarYear, read);
  }
  return rows;
}

/** The days of the year written as the ISO months start, for the lane's axis. */
function isoMonths(lib: LunarLib, from: string): IsoMonth[] {
  const stem = from.slice(0, -"01-01".length);
  const out: IsoMonth[] = [];
  for (let m = 1; m <= 12; m += 1) {
    const first = `${stem}${String(m).padStart(2, "0")}-01`;
    const offset = diffCall(lib, from, first);
    if (offset === null) continue;
    out.push({
      offset,
      name: lib.calendar.formatDate(first, TEXT_LOCALE, { month: "short" }),
    });
  }
  return out;
}

function readCalendar(
  lib: LunarLib,
  id: LunarCalendarId,
  window: { first: string; days: number },
  year: number,
  known: KnownYears | null,
  calls: string[] | null,
): ComparedCalendar {
  const months: ClippedMonth[] = [];
  for (let lunar = year - 1; lunar <= year + 1; lunar += 1) {
    const rows = rowsOf(lib, id, lunar, known, lunar === year ? calls : null);
    for (const row of rows) {
      const [run] = runsIn([row], window, (a, b) => diffCall(lib, a, b));
      if (run !== undefined) months.push({ row, run });
    }
    // A year past the one asked for is read only while the ISO year is not yet covered.
    if (lunar >= year && months.some((m) => m.run.to === window.days - 1))
      break;
  }
  const start = months.find((m) => m.run.startsYear && !m.run.startsBefore);
  const newYear = start?.row.first ?? null;
  const weekday =
    newYear === null
      ? null
      : lib.calendar.formatDate(newYear, TEXT_LOCALE, { weekday: "long" }) ||
        null;
  if (calls !== null && newYear !== null) {
    calls.push(
      `formatDate(${literal(newYear)}, ${literal(TEXT_LOCALE)}, { weekday: "long" }); // ${literal(weekday)}`,
    );
  }
  return {
    id,
    newYear,
    weekday,
    leap: [
      ...new Set(
        months.map((m) => m.run.code).filter((code) => isLeapCode(code)),
      ),
    ],
    months,
  };
}

/** A side's day numbers, for a calendar that prints them; `undefined` where months count from 1. */
function dayAtOf(
  lib: LunarLib,
  id: LunarCalendarId,
  first: string,
  known: KnownYears | null,
): DayAt | undefined {
  const row = lunarRow(id);
  if (
    row.source !== "calendrical" ||
    calendricalRow(row.id).kind !== "lunisolarPrintedDay"
  )
    return undefined;
  const kept = known?.days.get(id) ?? new Map<string, number>();
  known?.days.set(id, kept);
  return printedDayAt(
    lunarReader(lib, id),
    (days) => lib.calendrical.plain.addDate(first, { days }),
    kept,
  );
}

/** Every line the registry holds for the calendars of a pair, as the note joins them: its widest. */
export const allNotes = (pair: LunarPair): string | null =>
  lunarYearNote(pair, -Infinity, Infinity);

/**
 * The model of one ISO year, or `null` where the library gives no whole year. `known` shares the
 * months already read; `printed` collects the calls of the lunar year itself.
 */
function readYear(
  lib: LunarLib,
  pair: LunarPair,
  year: number,
  known: KnownYears | null,
  printed: string[] | null,
): ComparedYear | null {
  if (!Number.isInteger(year)) return null;
  const from = isoJan1(year);
  const next = isoJan1(year + 1);
  const days = from === "" ? null : diffCall(lib, from, next);
  if (days === null) return null;
  printed?.push(
    `diffDate(${literal(from)}, ${literal(next)}, "days"); // ${days}`,
  );
  const window = { first: from, days };
  const calendars = pair.map((id) =>
    readCalendar(lib, id, window, year, known, printed),
  );
  const [a, b] = calendars as [ComparedCalendar, ComparedCalendar];
  const { stretches, kinds } = compareRuns(
    a.months.map((m) => m.run),
    b.months.map((m) => m.run),
    {
      a: dayAtOf(lib, a.id, from, known),
      b: dayAtOf(lib, b.id, from, known),
    },
  );
  const startOf = (c: ComparedCalendar) =>
    c.months.find((m) => m.run.startsYear && !m.run.startsBefore)?.run.start;
  const [from1, from2] = [startOf(a), startOf(b)];
  return {
    year,
    from,
    days,
    calendars,
    stretches,
    // In a year a calendar has no date for every day of, there is nothing to set the other against.
    kinds: pair.some((id) => calendarRangeLineOfYear(id, year) !== "")
      ? NO_KINDS
      : kinds,
    daysApart:
      from1 === undefined || from2 === undefined ? null : from2 - from1,
    isoMonths: isoMonths(lib, from),
    note: lunarDaysNote(pair, year, from, `${from.slice(0, -5)}12-31`),
    calls: printed ?? [],
  };
}

/**
 * The model of an ISO year, with the lunar year's calls printed. `null` for a year that is no
 * whole number, or one the library places no year of days around.
 */
export function comparedYear(
  lib: LunarLib,
  pair: LunarPair,
  year: number,
  known: KnownYears | null = null,
): ComparedYear | null {
  return readYear(lib, pair, year, known, []);
}

// ---------------------------------------------------------------------------
// The strip and the jump
// ---------------------------------------------------------------------------

/** What differs in a year, strongest first: the New Year, a leap month, a month's start, nothing. */
export type StripKind = "newYear" | "leap" | "month" | "none";

export const strongest = (kinds: Kinds): StripKind =>
  kinds.newYear
    ? "newYear"
    : kinds.leap
      ? "leap"
      : kinds.month
        ? "month"
        : "none";

/** The kinds of one year, read once and kept. A year the library gives no days for differs in nothing. */
export function yearKinds(
  known: KnownYears,
  pair: LunarPair,
  year: number,
  lib: LunarLib,
): Kinds {
  const kept = known.kinds.get(year);
  if (kept !== undefined) return kept;
  const kinds = readYear(lib, pair, year, known, null)?.kinds ?? NO_KINDS;
  known.kinds.set(year, kinds);
  return kinds;
}
