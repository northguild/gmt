/**
 * Crescent Month Starts' controls as state: the year as typed, the sources switched on, the month
 * whose page shows and the reader's own values; the presets, the seed arguments and the permalink.
 *
 * No DOM. The WebMCP tool and the mount call the same functions. A link and the chat carry the same
 * flat keys.
 */
import { CRESCENT_EXAMPLES } from "~/data/crescent-examples";
import {
  STARTS_PRESETS,
  type StartsPreset,
} from "~/data/crescent-month-starts-presets";
import { CRESCENT_FIELDS, type CrescentState } from "./crescent-fields";
import type { CrescentLib } from "./crescent-lib";
import { readDay } from "./crescent-calls";
import { changedKeys, exampleOf } from "./crescent-state";
import {
  lettersOf,
  MONTH_CODES,
  OWN_SOURCE_ID,
  sourcesOf,
  type StartsInput,
} from "./crescent-month-starts";
import { readersDate, typedText } from "./year-input";

export const CUSTOM_PRESET_ID = "custom";

/** The page that shows when nothing names one. */
const DEFAULT_MONTH = "M09";

export interface StartsState {
  /** The year as typed; `null` until the reader's own year has been asked for. */
  year: string | null;
  /** The letters of the sources switched on. */
  shown: string;
  month: string;
  /** The reader's own criterion, kept while its source is off. */
  own: CrescentState;
  /** The crescent year of the reader's date, once asked for. */
  readersYear: string | null;
}

/** A state whose year is known. */
export type FilledState = StartsState & { year: string };

export interface CrescentMonthStartsArgs extends CrescentState {
  preset?: string;
  year?: number | string;
  shown?: string;
  month?: string;
}

const FIRST_PRESET = STARTS_PRESETS[0]!;
const OWN_LETTER = lettersOf([OWN_SOURCE_ID]);
const START_FROM = CRESCENT_EXAMPLES[0]!.id;

export const presetState = (preset: StartsPreset): StartsState => ({
  year: preset.year === null ? null : String(preset.year),
  shown: lettersOf(preset.sources),
  month: DEFAULT_MONTH,
  own: { example: START_FROM },
  readersYear: null,
});

export const inputOf = (state: FilledState): StartsInput => ({
  year: state.year,
  shown: state.shown,
  own: state.own,
});

/** Whether the args seed anything. */
export const isSeeded = (args: CrescentMonthStartsArgs): boolean =>
  Object.values(args).some((v) => v !== undefined);

/**
 * Seed arguments as controls. Values of the reader's own switch their source on unless `shown`
 * says otherwise.
 */
export function readArgs(args: CrescentMonthStartsArgs): StartsState {
  const state = presetState(
    STARTS_PRESETS.find((p) => p.id === args.preset) ?? FIRST_PRESET,
  );
  if (args.year !== undefined) state.year = typedText(args.year, "");
  const own: CrescentState = { example: args.example ?? START_FROM };
  for (const field of CRESCENT_FIELDS) {
    if (args[field] !== undefined) own[field] = args[field];
  }
  state.own = own;
  const given = args.example !== undefined || Object.keys(own).length > 1;
  if (args.shown !== undefined) {
    state.shown = sourcesOf(args.shown.toUpperCase())
      .map((s) => s.letter)
      .join("");
  } else if (given) {
    state.shown = sourcesOf(state.shown + OWN_LETTER)
      .map((s) => s.letter)
      .join("");
  }
  const month = args.month?.toUpperCase();
  if (month !== undefined && MONTH_CODES.includes(month)) state.month = month;
  return state;
}

/**
 * The state with its year: the crescent year of the reader's date, by the example the tool opens
 * with, where the state has none. A date outside the calendar's years leaves the year empty.
 */
export function filled(
  lib: Pick<CrescentLib, "crescent">,
  state: StartsState,
): FilledState {
  const year = readDay(lib, CRESCENT_EXAMPLES[0]!.criterion, readersDate()).date
    ?.year;
  const readersYear = year === undefined ? "" : String(year);
  return { ...state, readersYear, year: state.year ?? readersYear };
}

/** The preset whose year and sources the state shows; the reader's own values make it none. */
const literalPreset = (state: StartsState): StartsPreset | undefined =>
  state.shown.includes(OWN_LETTER)
    ? undefined
    : STARTS_PRESETS.find((p) => {
        const hit = presetState(p);
        const year = hit.year ?? state.readersYear;
        return hit.shown === state.shown && year === state.year;
      });

export const matchPreset = (state: StartsState): string =>
  literalPreset(state)?.id ?? CUSTOM_PRESET_ID;

/**
 * The permalink payload: the preset while the state shows one, else the year and the letters, with
 * the reader's own keys while their source is on. The month is written when it is not the default.
 */
export function permalinkOf(state: StartsState): Record<string, unknown> {
  const month = state.month === DEFAULT_MONTH ? {} : { month: state.month };
  const hit = literalPreset(state);
  if (hit) return { preset: hit.id, ...month };
  return {
    year: state.year ?? "",
    shown: state.shown,
    ...month,
    ...(state.shown.includes(OWN_LETTER)
      ? { ...changedKeys(state.own), example: exampleOf(state.own).id }
      : {}),
  };
}
