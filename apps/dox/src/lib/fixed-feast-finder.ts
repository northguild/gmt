/**
 * Pure facts for the Fixed Feast Finder.
 *
 * One month code and day, kept as typed, become one holiday rule per calendar: the Gregorian
 * `calendarFixed` rule and one rule for each registry row's `fixedKind`. The library judges each
 * rule (`isValidHolidayRule`) and places it in a year (`holidayDates`), so a date is 0, 1 or 2 ISO
 * dates. The tool holds no month length, no leap rule and no day range: a lane the library
 * refuses says so in words, and every date is the library's answer.
 *
 * No DOM. This module holds the lanes, the state, the arguments a link or the chat can seed and
 * `feastFacts`, which the mount and the WebMCP tool both call. The years around the chosen one
 * are read by `fixed-feast-scan.ts`, the only other module that calls `holidayDates`.
 */
import type { HolidayRule } from "@northguild/gmt";
import {
  FEAST_PRESETS,
  type FeastPreset,
} from "~/data/fixed-feast-finder-presets";
import {
  CALENDRICAL_CALENDARS,
  type CalendricalId,
} from "./calendrical-calendars";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { formatRuleLine } from "./holiday-codec";
import { loadHolidayLib, type HolidayLib } from "./holiday-lib";
import { YEAR_MAX, YEAR_MIN } from "./holiday-rule-builder";
import { datesIn } from "./fixed-feast-scan";
import { literal } from "./literal";
import { encodeWidgetPermalink } from "./widget-permalink";
import { integerText, yearNumber } from "./year-input";

export { FEAST_PRESETS } from "~/data/fixed-feast-finder-presets";

export const CUSTOM_PRESET_ID = "custom";
/** How many years each side of the chosen one the scan reads. */
export const WINDOW_SPAN = 50;
/** The locale the landing days are written in unless the reader picks another. */
export const DEFAULT_LOCALE = "en";
/** The name a rule carries: the codec writes it into the Builder link. */
const RULE_NAME = "Feast";

/** The library the Finder reads: dates from the holiday lib, day text from the plain lib. */
export interface FeastLib {
  holiday: Pick<HolidayLib, "holidayDates" | "isValidHolidayRule">;
  plain: Pick<CalendricalLib["plain"], "formatDate">;
}

export async function loadFeastLib(): Promise<FeastLib> {
  const [holiday, calendrical] = await Promise.all([
    loadHolidayLib(),
    loadCalendricalLib(),
  ]);
  return { holiday, plain: calendrical.plain };
}

// ---------------------------------------------------------------------------
// State and arguments
// ---------------------------------------------------------------------------

export interface FeastState {
  /** As typed: the library judges it. */
  monthCode: string;
  day: string;
  year: string;
  locale: string;
}

export interface FixedFeastFinderArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  monthCode?: string;
  day?: number | string;
  year?: number | string;
  locale?: string;
}

export function presetState(
  preset: FeastPreset,
  locale: string = DEFAULT_LOCALE,
): FeastState {
  return {
    monthCode: preset.monthCode,
    day: String(preset.day),
    year: String(preset.year),
    locale,
  };
}

const DEFAULT_PRESET = FEAST_PRESETS[0]!;

/** Whether the args seed anything. */
export function isSeeded(args: FixedFeastFinderArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

/** A number or text kept as typed, so a link can carry what it was copied from. */
const typed = (value: unknown, fallback: string): string => {
  const whole = integerText(value);
  if (whole !== null) return whole;
  return typeof value === "string" && value.trim() !== "" ? value : fallback;
};

/** Seed arguments as controls; whatever is not given comes from the named (or first) preset. */
export function readArgs(args: FixedFeastFinderArgs): FeastState {
  const named = FEAST_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? DEFAULT_PRESET);
  return {
    monthCode:
      typeof args.monthCode === "string" && args.monthCode.trim() !== ""
        ? args.monthCode.trim()
        : state.monthCode,
    day: typed(args.day, state.day),
    year: typed(args.year, state.year),
    locale:
      typeof args.locale === "string" && args.locale !== ""
        ? args.locale
        : state.locale,
  };
}

/** The preset the month, day and year match, or `custom`. */
export function matchPreset(state: FeastState): string {
  const hit = FEAST_PRESETS.find(
    (p) =>
      p.monthCode === state.monthCode &&
      String(p.day) === state.day &&
      String(p.year) === state.year,
  );
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `{ preset }` while the state matches one, else every value as typed. */
export function permalinkOf(state: FeastState): Record<string, unknown> {
  const preset = matchPreset(state);
  const base =
    preset === CUSTOM_PRESET_ID
      ? { monthCode: state.monthCode, day: state.day, year: state.year }
      : { preset };
  return state.locale === DEFAULT_LOCALE
    ? base
    : { ...base, locale: state.locale };
}

/** The chosen year as a number, or `null` when the text is no whole number. */
export function chosenYear(year: string): number | null {
  const n = yearNumber(year);
  return Number.isInteger(n) ? n : null;
}

// ---------------------------------------------------------------------------
// Lanes
// ---------------------------------------------------------------------------

export type FeastRow = "gregory" | CalendricalId;

export interface FeastRule {
  row: FeastRow;
  label: string;
  rule: HolidayRule;
}

/**
 * One rule per lane: the Gregorian `calendarFixed` rule, then one for each registry row, built
 * from the row's own `fixedKind`. A new calendar in the registry is a new lane here.
 */
export function feastRules(monthCode: string, day: number): FeastRule[] {
  return [
    {
      row: "gregory",
      label: "Gregorian",
      rule: {
        kind: "calendarFixed",
        calendar: "gregory",
        monthCode,
        day,
        name: RULE_NAME,
      },
    },
    ...CALENDRICAL_CALENDARS.map(({ id, label, fixedKind }): FeastRule => ({
      row: id,
      label,
      rule: { kind: fixedKind, monthCode, day, name: RULE_NAME },
    })),
  ];
}

/** The rules for the typed month and day; a day that is no whole number reaches the library as NaN. */
export function rulesOf(
  state: Pick<FeastState, "monthCode" | "day">,
): FeastRule[] {
  return feastRules(state.monthCode, yearNumber(state.day));
}

interface FeastCall {
  call: string;
  result: unknown;
}

export interface FeastLane extends FeastRule {
  /** This lane's own `isValidHolidayRule` answer. */
  valid: boolean;
  /** `holidayDates(rule, year)`: 0, 1 or 2 ISO dates; empty for a lane the library refused. */
  inYear: readonly string[];
}

export interface FeastFacts {
  /** `refused` when the year is no whole number or the library refused every lane: NO SIGNAL. */
  kind: "refused" | "found";
  lanes: readonly FeastLane[];
  /** Every call made, in order. */
  calls: readonly FeastCall[];
}

/**
 * The facts for the typed month, day and year. A lane the library refuses has `valid: false`
 * and no dates; the others are placed by `holidayDates`.
 */
export function feastFacts(
  lib: FeastLib,
  state: Pick<FeastState, "monthCode" | "day" | "year">,
): FeastFacts {
  const year = chosenYear(state.year);
  const calls: FeastCall[] = [];
  const lanes = rulesOf(state).map((lane): FeastLane => {
    const valid = lib.holiday.isValidHolidayRule(lane.rule);
    calls.push({
      call: `isValidHolidayRule(${literal(lane.rule)})`,
      result: valid,
    });
    if (!valid || year === null) return { ...lane, valid, inYear: [] };
    const inYear = datesIn(lib, lane.rule, year);
    calls.push({
      call: `holidayDates(${literal(lane.rule)}, ${year})`,
      result: inYear,
    });
    return { ...lane, valid, inYear };
  });
  const found = year !== null && lanes.some((l) => l.valid);
  return { kind: found ? "found" : "refused", lanes, calls };
}

/** The most call lines a year prints: a validity check and a placing for each lane. */
export const MAX_CALL_LINES = (CALENDRICAL_CALENDARS.length + 1) * 2;

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

/** One date as the library writes it in `locale`: a short month and the day. */
function landingText(
  lib: Pick<FeastLib, "plain">,
  iso: string,
  locale: string,
): string {
  return lib.plain.formatDate(iso, locale, { month: "short", day: "numeric" });
}

/** What a lane reads in a year: `7 Jan`, `no date that year`, or `twice: 1 Jan and 31 Dec`. */
export function inYearText(
  lib: Pick<FeastLib, "plain">,
  dates: readonly string[],
  locale: string,
): string {
  const [first, second] = dates;
  if (first === undefined) return "no date that year";
  const one = landingText(lib, first, locale);
  return second === undefined
    ? one
    : `twice: ${one} and ${landingText(lib, second, locale)}`;
}

// ---------------------------------------------------------------------------
// Hand-off
// ---------------------------------------------------------------------------

/**
 * The permalink that opens a lane's rule in the Holiday Rule Builder, or `null` when the library
 * refused the rule. The Builder reads a year only within its own range, so a year outside it is
 * left out and the Builder shows its own.
 */
export function builderLink(
  lane: FeastLane,
  year: number | null,
): string | null {
  if (!lane.valid) return null;
  const inRange = year !== null && year >= YEAR_MIN && year <= YEAR_MAX;
  return encodeWidgetPermalink("holidays", {
    rules: formatRuleLine(lane.rule),
    ...(inRange ? { year } : {}),
  });
}
