/**
 * Moving Feasts: the offsets, the presets, the state and the arguments a link or the chat can
 * seed, and the years the library takes.
 *
 * No DOM. No string here names a country, a statute or an operator; the labels name the feast,
 * which is the date's name in every calendar that uses it.
 */
import { Temporal, type EasterComputus } from "@northguild/gmt";
import { integerText } from "./year-input";

// ---------------------------------------------------------------------------
// The offsets, the series and the presets
// ---------------------------------------------------------------------------

interface FeastOffset {
  offset: number;
  label: string;
}

/** The days from Easter the page offers, each with the feast's name. */
export const FEAST_OFFSETS: readonly FeastOffset[] = [
  { offset: -46, label: "Easter −46 (Ash Wednesday)" },
  { offset: -2, label: "Easter −2 (Good Friday)" },
  { offset: 0, label: "Easter Sunday" },
  { offset: 1, label: "Easter +1 (Easter Monday)" },
  { offset: 39, label: "Easter +39 (Ascension)" },
  { offset: 49, label: "Easter +49 (Pentecost)" },
  { offset: 50, label: "Easter +50 (Whit Monday)" },
];

const DEFAULT_OFFSETS: readonly number[] = [-2, 0, 1];

export type ComputusChoice = EasterComputus | "both";
export const COMPUTUS_CHOICES: readonly ComputusChoice[] = [
  "gregory",
  "julian",
  "both",
];
export const COMPUTUS_LABELS: Record<ComputusChoice, string> = {
  gregory: "Gregorian",
  julian: "Julian",
  both: "Both",
};

/** The series a state draws. */
export function seriesOf(choice: ComputusChoice): EasterComputus[] {
  return choice === "both" ? ["gregory", "julian"] : [choice];
}

/** The grid's months when nothing falls outside them. */
export const GRID_FROM = 2;
export const GRID_TO = 6;

interface FeastPreset {
  id: string;
  label: string;
  description: string;
  /** Carried as a literal; the page never reads the clock for a preset. */
  year: number;
  month: number;
  weekday: number;
  ordinal: string;
}

export const FEAST_PRESETS: readonly FeastPreset[] = [
  {
    id: "third-wednesday",
    label: "Third Wednesday of March",
    description:
      "The third Wednesday of a month falls between the 15th and the 21st, so it is never earlier or later than that.",
    year: 2026,
    month: 3,
    weekday: 3,
    ordinal: "3",
  },
  {
    id: "last-sunday-march",
    label: "Last Sunday of March",
    description:
      "In 2026 March has five Sundays, so the last Sunday is also the fifth: the day carries the ordinals 5 and -1.",
    year: 2026,
    month: 3,
    weekday: 7,
    ordinal: "last",
  },
  {
    id: "last-sunday-october",
    label: "Last Sunday of October",
    description:
      "The last Sunday of a month is a rule that stays put while its date moves from year to year.",
    year: 2026,
    month: 10,
    weekday: 7,
    ordinal: "last",
  },
  {
    id: "fifth-friday",
    label: "Fifth Friday of February",
    description:
      "February 2026 has four Fridays, so there is no fifth one and the answer is empty. Switch the month to January, which has five.",
    year: 2026,
    month: 2,
    weekday: 5,
    ordinal: "5",
  },
];

export const CUSTOM_PRESET_ID = "custom";

// ---------------------------------------------------------------------------
// State and arguments
// ---------------------------------------------------------------------------

export interface FeastsState {
  /** The text typed: any integer is passed to the library, which judges it. */
  year: string;
  /** Toggled offsets, ascending, each one of `FEAST_OFFSETS`. */
  offsets: number[];
  computus: ComputusChoice;
  month: string;
  /** ISO weekday `1`..`7`. */
  weekday: string;
  /** `1`..`5`, `-1`..`-5` or `last`. */
  ordinal: string;
}

export function presetState(
  preset: FeastPreset,
  keep?: Pick<FeastsState, "offsets" | "computus">,
): FeastsState {
  return {
    year: String(preset.year),
    offsets: keep ? [...keep.offsets] : [...DEFAULT_OFFSETS],
    computus: keep ? keep.computus : "both",
    month: String(preset.month),
    weekday: String(preset.weekday),
    ordinal: preset.ordinal,
  };
}

export const ORDINAL_VALUES: readonly string[] = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "-1",
  "-2",
  "-3",
  "-4",
  "-5",
  "last",
];

export interface MovingFeastsArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  year?: number | string;
  offsets?: number[] | string;
  computus?: string;
  month?: number | string;
  weekday?: number | string;
  ordinal?: number | string;
  /** The chat's name for `ordinal`. */
  n?: number | string;
}

/** Whether the args seed anything. */
export function isSeeded(args: MovingFeastsArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

function offsetsOfArg(value: unknown): number[] | null {
  const items: unknown[] | null = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/[\s,]+/).filter((s) => s !== "")
      : null;
  if (items === null) return null;
  // An empty list is the reader's choice of no offsets, not a missing value.
  if (items.length === 0) return [];
  const known = new Set(FEAST_OFFSETS.map((o) => o.offset));
  const picked = new Set(
    items.map(Number).filter((n) => Number.isInteger(n) && known.has(n)),
  );
  return picked.size === 0
    ? null
    : FEAST_OFFSETS.map((o) => o.offset).filter((n) => picked.has(n));
}

function ordinalOfArg(value: unknown): string | null {
  if (value === "last") return "last";
  const text = integerText(value);
  return text !== null && ORDINAL_VALUES.includes(text) ? text : null;
}

/**
 * Seed arguments as controls. Typed values (the chat) and their text forms (a
 * permalink) both land here; anything unusable falls back to the first
 * preset's value for that control. An offset the page does not offer is
 * dropped. An empty `offsets` list toggles every offset off.
 */
export function readArgs(args: MovingFeastsArgs): FeastsState {
  const named = FEAST_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? FEAST_PRESETS[0]!);
  const year = integerText(args.year);
  if (year !== null) state.year = year;
  const offsets = offsetsOfArg(args.offsets);
  if (offsets !== null) state.offsets = offsets;
  // Links shared before the library's `EasterComputus` wrote `gregorian`.
  const computus = args.computus === "gregorian" ? "gregory" : args.computus;
  if (
    typeof computus === "string" &&
    (COMPUTUS_CHOICES as readonly string[]).includes(computus)
  ) {
    state.computus = computus as ComputusChoice;
  }
  const month = integerText(args.month);
  if (month !== null && Number(month) >= 1 && Number(month) <= 12) {
    state.month = month;
  }
  const weekday = integerText(args.weekday);
  if (weekday !== null && Number(weekday) >= 1 && Number(weekday) <= 7) {
    state.weekday = weekday;
  }
  const ordinal = ordinalOfArg(args.ordinal ?? args.n);
  if (ordinal !== null) state.ordinal = ordinal;
  return state;
}

/** The preset the section 2 controls and the year match, or `custom`. */
export function matchPreset(state: FeastsState): string {
  const hit = FEAST_PRESETS.find(
    (p) =>
      String(p.year) === state.year &&
      String(p.month) === state.month &&
      String(p.weekday) === state.weekday &&
      p.ordinal === state.ordinal,
  );
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `preset` first when the state matches one. */
export function permalinkOf(state: FeastsState): Record<string, unknown> {
  const preset = matchPreset(state);
  return {
    ...(preset === CUSTOM_PRESET_ID ? {} : { preset }),
    year: state.year,
    offsets: state.offsets.join(","),
    computus: state.computus,
    month: state.month,
    weekday: state.weekday,
    ordinal: state.ordinal,
  };
}

// ---------------------------------------------------------------------------
// The years the library takes
// ---------------------------------------------------------------------------

/** The year and month of a returned date, or `null` when the polyfill cannot
 *  place it. */
export function yearMonthOf(
  date: string,
): { year: number; month: number } | null {
  try {
    const d = Temporal.PlainDate.from(date);
    return { year: d.year, month: d.month };
  } catch {
    return null;
  }
}

/** The lowest and highest ISO year the library takes. */
export const YEAR_LOWEST = -271821;
export const YEAR_HIGHEST = 275760;

/** Whether the library takes this year at all. Anything else is NO SIGNAL
 *  with an empty grid; a year inside is always answered from library calls. */
export function yearTaken(year: number): boolean {
  return Number.isInteger(year) && year >= YEAR_LOWEST && year <= YEAR_HIGHEST;
}

/** A whole year past what the library takes: an answer with no date, not a refusal. */
export function yearOutside(year: number): boolean {
  return Number.isInteger(year) && !yearTaken(year);
}

/** The ISO year of a returned date, or `null` when it cannot be placed. */
export function yearOfDate(date: string): number | null {
  return yearMonthOf(date)?.year ?? null;
}
