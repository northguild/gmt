/**
 * Pure facts for the Calendar Lag Ruler.
 *
 * The lag of a calendar on an ISO day is how many days its date of the same month and day, in the
 * same year number, sits after that ISO day. It is read from the library only: the calendar's
 * `buildDateFromXCalendarYear` builds that date and the plain `diffDate` counts the days between.
 * A day the calendar has no date for (`""` from the build) reads "no date", a correct answer.
 *
 * No DOM, no month length, no leap rule and no century rule: a step is found by bisecting the
 * days between two readings with the plain `addDate` and `diffDate`. This module holds the state,
 * the arguments a link or the chat can seed, `lagAt`, `stepsBetween` and `yearFacts`, which the
 * mount, the scan and the WebMCP tool all call.
 */
import { LAG_PRESETS, type LagPreset } from "~/data/calendar-lag-ruler-presets";
import {
  CALENDRICAL_CALENDARS,
  GREGORY_MONTH_CALENDARS,
  type GregoryMonthId,
} from "./calendrical-calendars";
import type { CalendricalCall, CalendricalLib } from "./calendrical-lib";
import { LONG_OPTIONS } from "./calendrical-text";
import { literal } from "./literal";
import { integerText, readersYear } from "./year-input";

export { LAG_PRESETS } from "~/data/calendar-lag-ruler-presets";

export const CUSTOM_PRESET_ID = "custom";
/** How far the slider's ends are from the reader's year. */
export const WINDOW_SPAN = 2000;
/** The locale the step days are written in. */
const TEXT_LOCALE = "en";

// ---------------------------------------------------------------------------
// State and arguments
// ---------------------------------------------------------------------------

export interface LagState {
  /** The text typed: any integer is passed to the library, which judges it. */
  year: string;
}

export interface CalendarLagRulerArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  year?: number | string;
}

export function presetState(
  preset: LagPreset,
  thisYear: number = readersYear(),
): LagState {
  return { year: String(preset.year ?? thisYear) };
}

const DEFAULT_PRESET = LAG_PRESETS.at(-1)!;

/** Whether the args seed anything. */
export function isSeeded(args: CalendarLagRulerArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

/**
 * Seed arguments as controls. A typed year (the chat) and its text form (a permalink) both land
 * here; a year that is not an integer keeps its text, so a link can carry what it was copied from.
 */
export function readArgs(
  args: CalendarLagRulerArgs,
  thisYear: number = readersYear(),
): LagState {
  const named = LAG_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? DEFAULT_PRESET, thisYear);
  const year = integerText(args.year);
  if (year !== null) state.year = year;
  else if (typeof args.year === "string" && args.year.trim() !== "") {
    state.year = args.year;
  }
  return state;
}

/** The preset the year matches, or `custom`. */
export function matchPreset(
  state: LagState,
  thisYear: number = readersYear(),
): string {
  const hit = LAG_PRESETS.find(
    (p) => presetState(p, thisYear).year === state.year,
  );
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `{ preset }` alone while the year matches one, else the year as typed. */
export function permalinkOf(
  state: LagState,
  thisYear: number = readersYear(),
): Record<string, unknown> {
  const preset = matchPreset(state, thisYear);
  return preset === CUSTOM_PRESET_ID ? { year: state.year } : { preset };
}

// ---------------------------------------------------------------------------
// One reading
// ---------------------------------------------------------------------------

export type LagReading =
  /** `days` from the library's `diffDate`: positive is after the ISO day. */
  | {
      kind: "lag";
      days: number;
      call: CalendricalCall;
      diff: CalendricalCall;
    }
  /** The calendar's build returned `""`: it has no date for that month and day. */
  | { kind: "no-date"; call: CalendricalCall };

export interface LagStep {
  /** The first ISO day with the new reading. */
  iso: string;
  before: LagReading;
  after: LagReading;
}

interface LagYearRow {
  id: GregoryMonthId;
  jan1: LagReading;
  stepsInYear: readonly LagStep[];
}

export interface LagYearFacts {
  year: number;
  rows: readonly LagYearRow[];
  /** Every call made for the year, in the order they ran. */
  calls: readonly CalendricalCall[];
}

/** What a reading is compared by: two readings with one key are the same lag. */
export const readingKey = (r: LagReading): string =>
  r.kind === "lag" ? String(r.days) : "no date";

export const labelOf = (id: GregoryMonthId): string =>
  CALENDRICAL_CALENDARS.find((row) => row.id === id)!.label;

/**
 * The lag of calendar `id` on ISO day `iso`, or `null` when the library does not read `iso`.
 */
export function lagAt(
  lib: CalendricalLib,
  id: GregoryMonthId,
  iso: string,
): LagReading | null {
  const { plain } = lib;
  const year = plain.parseYearFromDate(iso);
  const monthCode = plain.parseMonthCodeFromCalendarDate(iso);
  const day = plain.parseDayFromDate(iso);
  if (year === "" || monthCode === "" || day === "") return null;
  const call = lib.gregoryMonth[id].buildFromYear(
    Number(year),
    monthCode,
    Number(day),
  );
  if (call.result === "") return { kind: "no-date", call };
  const days = plain.diffDate(iso, call.result, "days");
  if (typeof days !== "number") return null;
  return {
    kind: "lag",
    days,
    call,
    diff: {
      call: `diffDate(${literal(iso)}, ${literal(call.result)}, "days")`,
      result: String(days),
    },
  };
}

/** 1 January of `year` as an ISO date text; `""` for a year that is no integer. */
export function isoJan1(year: number): string {
  if (!Number.isInteger(year)) return "";
  const digits =
    year >= 0 && year <= 9999
      ? String(year).padStart(4, "0")
      : `${year < 0 ? "-" : "+"}${String(Math.abs(year)).padStart(6, "0")}`;
  return `${digits}-01-01`;
}

// ---------------------------------------------------------------------------
// Steps
// ---------------------------------------------------------------------------

/**
 * The first ISO day after `from` whose reading is not `cur`'s, given that `from` reads as `cur`
 * and `to` does not. Bisects with `addDate` and `diffDate`, so it holds no calendar rule.
 */
function firstChange(
  lib: CalendricalLib,
  id: GregoryMonthId,
  from: string,
  to: string,
  cur: LagReading,
): LagStep | null {
  const { plain } = lib;
  let lo = from;
  let hi = to;
  let span = plain.diffDate(lo, hi, "days");
  while (typeof span === "number" && span > 1) {
    const mid = plain.addDate(lo, { days: Math.floor(span / 2) });
    const at = mid === "" ? null : lagAt(lib, id, mid);
    if (at === null) return null;
    if (readingKey(at) === readingKey(cur)) lo = mid;
    else hi = mid;
    span = plain.diffDate(lo, hi, "days");
  }
  const after = lagAt(lib, id, hi);
  return after === null ? null : { iso: hi, before: cur, after };
}

/**
 * Every step between ISO day `from` and ISO day `to`: each ISO day whose reading is not the day
 * before's, in order. Assumes the readings between two steps do not return to an earlier one,
 * which holds for a year's walk, and returns `null` when the library does not read an end.
 */
export function stepsBetween(
  lib: CalendricalLib,
  id: GregoryMonthId,
  from: string,
  to: string,
): LagStep[] | null {
  const end = lagAt(lib, id, to);
  let cur = lagAt(lib, id, from);
  if (end === null || cur === null) return null;
  const steps: LagStep[] = [];
  let start = from;
  while (readingKey(cur) !== readingKey(end)) {
    const step = firstChange(lib, id, start, to, cur);
    if (step === null) return null;
    steps.push(step);
    cur = step.after;
    start = step.iso;
  }
  return steps;
}

/**
 * The facts for one year: each calendar's reading on 1 January and the steps from 1 January up to
 * 1 January of the next year. `null` when the library does not read the year (NO SIGNAL).
 */
export function yearFacts(
  lib: CalendricalLib,
  year: number,
): LagYearFacts | null {
  const from = isoJan1(year);
  const to = isoJan1(year + 1);
  if (from === "" || to === "") return null;
  const rows: LagYearRow[] = [];
  const calls: CalendricalCall[] = [];
  for (const id of GREGORY_MONTH_CALENDARS) {
    const jan1 = lagAt(lib, id, from);
    const steps = stepsBetween(lib, id, from, to);
    if (jan1 === null || steps === null) return null;
    rows.push({ id, jan1, stepsInYear: steps });
    for (const r of [jan1, ...steps.map((s) => s.after)]) {
      calls.push(r.call);
      if (r.kind === "lag") calls.push(r.diff);
    }
  }
  return { year, rows, calls };
}

/** The most call lines a year prints: per calendar, a build and a diff for 1 January and 2 steps. */
export const MAX_CALL_LINES = GREGORY_MONTH_CALENDARS.length * 6;

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

const days = (n: number): string => `${n} ${n === 1 ? "day" : "days"}`;

/** A reading as a phrase: `13 days after ISO`, `same day as ISO`, `no date`. */
export function readingText(r: LagReading): string {
  if (r.kind === "no-date") return "no date";
  if (r.days === 0) return "same day as ISO";
  return `${days(Math.abs(r.days))} ${r.days > 0 ? "after" : "before"} ISO`;
}

/** A reading as the short text a lane's run carries: `13 d`, `no date`. */
export const runText = (r: LagReading): string =>
  r.kind === "lag" ? `${r.days} d` : "no date";

/** The ISO day of a step as the library writes it in `TEXT_LOCALE`. */
export function stepDayText(lib: CalendricalLib, iso: string): string {
  return lib.plain.formatDate(iso, TEXT_LOCALE, LONG_OPTIONS);
}
