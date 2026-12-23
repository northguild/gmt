/**
 * The Rokuyō Day Finder's facts: what the reader asked for, one ISO year read day by day, and the
 * days of it that have the name. No DOM and no words for the screen.
 *
 * The library answers every day: `rokuyoDay` asks all three ways of numbering the winter of
 * 2033-34, and none is preferred. A year is read once; a change of name or weekday only filters
 * what was read. Nothing here supplies a name the reader did not give.
 */
import type { JapaneseLunisolarResolution, Rokuyo } from "@northguild/gmt";
import { JAPANESE_RANGE } from "~/data/japanese-lunisolar";
import {
  CUSTOM_PRESET_ID,
  FINDER_PRESETS,
} from "~/data/rokuyo-day-finder-presets";
import { ROKUYO_NAMES } from "~/data/rokuyo-names";
import type { JapaneseLib } from "./japanese-lib";
import { RESOLUTIONS, rokuyoDay, type RokuyoDay } from "./japanese-reader";
import { integerText, yearNumber } from "./year-input";

export interface RokuyoDayFinderArgs {
  preset?: string;
  rokuyo?: string;
  year?: number | string;
  weekday?: number | string;
  date?: string;
}

export interface FinderState {
  rokuyo: Rokuyo | null;
  /** The ISO year as typed. */
  year: string;
  /** ISO weekday, 1 (Monday) to 7; `null` for any. */
  weekday: number | null;
  /** The ISO date the plates show, or `null` for none. */
  shown: string | null;
}

export const YEAR_BOUNDS = {
  min: JAPANESE_RANGE.firstYear,
  max: JAPANESE_RANGE.lastYear,
};

const isRokuyo = (value: unknown): value is Rokuyo =>
  typeof value === "string" && Object.hasOwn(ROKUYO_NAMES, value);

/** The reader's own year, kept inside the years the calendar has. */
const clamped = (year: number): string =>
  String(Math.min(YEAR_BOUNDS.max, Math.max(YEAR_BOUNDS.min, year)));

export function weekdayOf(value: unknown): number | null {
  const n = Number(integerText(value) ?? Number.NaN);
  return n >= 1 && n <= 7 ? n : null;
}

export const isSeeded = (args: RokuyoDayFinderArgs): boolean =>
  [args.preset, args.rokuyo, args.year, args.weekday, args.date].some(
    (v) => v !== undefined,
  );

/** The year a preset sets; `null` for an id the list does not hold. */
export function presetYear(id: string, thisYear: number): string | null {
  const preset = FINDER_PRESETS.find((p) => p.id === id);
  if (preset === undefined) return null;
  return preset.year === null ? clamped(thisYear) : String(preset.year);
}

/** The preset whose year the state holds, or the custom entry. */
export const matchPreset = (year: string, thisYear: number): string =>
  FINDER_PRESETS.find((p) => presetYear(p.id, thisYear) === year)?.id ??
  CUSTOM_PRESET_ID;

/**
 * The state an argument object asks for. A year is kept as typed, so a cleared or refused one
 * reopens as it was; with none, a date gives its own year, else it is the reader's.
 */
export function readArgs(
  args: RokuyoDayFinderArgs,
  thisYear: number,
): FinderState {
  const shown = typeof args.date === "string" && args.date ? args.date : null;
  const ofPreset =
    args.preset === undefined ? null : presetYear(args.preset, thisYear);
  const year =
    args.year === undefined
      ? (ofPreset ?? /^\d{4}(?=-)/.exec(shown ?? "")?.[0] ?? clamped(thisYear))
      : String(args.year);
  return {
    rokuyo: isRokuyo(args.rokuyo) ? args.rokuyo : null,
    year,
    weekday: weekdayOf(args.weekday),
    shown,
  };
}

/** The permalink's arguments: strings only, so a link keeps a year or a weekday of any size. */
export function permalinkOf(state: FinderState): Record<string, string> {
  return {
    ...(state.rokuyo === null ? {} : { rokuyo: state.rokuyo }),
    year: state.year,
    ...(state.weekday === null ? {} : { weekday: String(state.weekday) }),
    ...(state.shown === null ? {} : { date: state.shown }),
  };
}

interface YearDay {
  iso: string;
  /** 1 to 12. */
  month: number;
  day: number;
  /** 1 (Monday) to 7. */
  weekday: number;
  reading: RokuyoDay;
}

export interface RokuyoYear {
  year: number;
  days: readonly YearDay[];
}

/** An ISO 8601 year: four digits, or a sign and six outside 0000 to 9999. */
function isoYear(year: number): string {
  if (year >= 0 && year <= 9999) return String(year).padStart(4, "0");
  return `${year < 0 ? "-" : "+"}${String(Math.abs(year)).padStart(6, "0")}`;
}

function readYear(lib: JapaneseLib, year: number): RokuyoYear | null {
  const first = `${isoYear(year)}-01-01`;
  if (!lib.calendar.isValidDate(first)) return null;
  const prefix = first.slice(0, -"01-01".length);
  const days: YearDay[] = [];
  for (let iso = first, n = 1; iso.startsWith(prefix); n += 1) {
    const weekday = lib.calendar.parseDayOfWeekFromDate(iso);
    if (typeof weekday !== "number") break;
    days.push({
      iso,
      month: Number(iso.slice(-5, -3)),
      day: Number(iso.slice(-2)),
      weekday,
      reading: rokuyoDay(lib, iso),
    });
    iso = lib.calendar.addDate(first, { days: n });
  }
  return { year, days };
}

let lastRead: { lib: JapaneseLib; year: number; read: RokuyoYear | null };

/**
 * One ISO year, each day read once; the last year read is kept. `null` for text that is no year.
 * A year outside the calendar reads, with every day outside it.
 */
export function rokuyoYear(lib: JapaneseLib, text: string): RokuyoYear | null {
  const year = yearNumber(text);
  if (!Number.isInteger(year)) return null;
  if (lastRead?.lib !== lib || lastRead.year !== year) {
    lastRead = { lib, year, read: readYear(lib, year) };
  }
  return lastRead.read;
}

/** Whether no day of the year has a date in this calendar. */
export const isOutside = (year: RokuyoYear): boolean =>
  year.days.every((d) => d.reading.kind === "outside");

/** How many days of the year the three resolutions name differently. */
export const yearDiffers = (year: RokuyoYear): number =>
  year.days.filter((d) => d.reading.kind === "split").length;

/** The days of each month the calendar has, as the first and last day of the month; 0 for none. */
export function monthSpans(
  year: RokuyoYear | null,
): { from: number; days: number }[] {
  const spans = Array.from({ length: 12 }, () => ({ from: 0, days: 0 }));
  for (const d of year?.days ?? []) {
    if (d.reading.kind === "outside" || d.reading.kind === "refused") continue;
    const span = spans[d.month - 1]!;
    span.from ||= d.day;
    span.days = d.day;
  }
  return spans;
}

interface PartMatch {
  date: string;
  /** The resolutions that give the name: one or two. */
  resolutions: readonly JapaneseLunisolarResolution[];
}

export interface Matches {
  /** Days all three resolutions give the name. */
  every: readonly string[];
  /** Days only some give it. */
  some: readonly PartMatch[];
}

export const NO_MATCHES: Matches = { every: [], some: [] };

/** The resolutions that give `rokuyo` on a day, in the order of `RESOLUTIONS`; none where none. */
function givenBy(
  reading: RokuyoDay,
  rokuyo: Rokuyo,
): readonly JapaneseLunisolarResolution[] {
  if (reading.kind === "one") {
    return reading.rokuyo === rokuyo ? RESOLUTIONS : [];
  }
  if (reading.kind !== "split") return [];
  return reading.answers.find((a) => a.rokuyo === rokuyo)?.by ?? [];
}

/** The days of a read year that have the name on the weekday; no name matches nothing. */
export function matchesOf(
  year: RokuyoYear | null,
  rokuyo: Rokuyo | null,
  weekday: number | null,
): Matches {
  if (year === null || rokuyo === null) return NO_MATCHES;
  const every: string[] = [];
  const some: PartMatch[] = [];
  for (const day of year.days) {
    if (weekday !== null && day.weekday !== weekday) continue;
    const by = givenBy(day.reading, rokuyo);
    if (by.length === RESOLUTIONS.length) every.push(day.iso);
    else if (by.length > 0) some.push({ date: day.iso, resolutions: by });
  }
  return { every, some };
}

/** The first matching day of the year, or `null`. */
export function firstMatch({ every, some }: Matches): string | null {
  return [every[0], some[0]?.date].filter(Boolean).sort()[0] ?? null;
}
