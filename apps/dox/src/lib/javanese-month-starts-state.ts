/**
 * Javanese Month Starts' controls as state: the year as typed, the month shown, the crescent rule
 * and the start the reader typed; the presets, the seed arguments and the permalink.
 *
 * No DOM. The WebMCP tool and the mount call the same functions. A link and the chat carry the same
 * flat keys.
 */
import {
  JAVANESE_STARTS_PRESETS,
  OPENING_EXAMPLE,
  type JavaneseStartsPreset,
} from "~/data/javanese-month-starts-presets";
import type { CrescentState } from "./crescent-fields";
import { criterionArgs, criterionKeys, isOwnCriterion } from "./crescent-state";
import type { JavaneseLib } from "./javanese-lib";
import {
  MONTH_CODES,
  type JavaneseStartsInput,
} from "./javanese-month-starts-read";
import { readEach, readersJavaneseYear } from "./javanese-reader";
import { readersDate, typedText } from "./year-input";

export const CUSTOM_PRESET_ID = "custom";

/** The page that shows where the reader's own month is not asked for. */
export const DEFAULT_MONTH = "M09";

export interface JavaneseMonthStartsArgs extends CrescentState {
  preset?: string;
  year?: number | string;
  month?: string;
  announced?: string;
  announcedMonth?: string;
}

export interface JavaneseStartsState {
  /** The year as typed; `null` until the reader's own year has been asked for. */
  year: string | null;
  /** `null` until the reader's own month has been asked for. */
  month: string | null;
  criterion: CrescentState;
  announced: string;
  /** The month `announced` belongs to; `null` for the month shown. */
  announcedMonth: string | null;
  /** The Javanese year and month of the reader's date, once asked for. */
  readers: { year: string; month: string } | null;
}

/** A state whose year and months are known. */
export type FilledState = JavaneseStartsState & {
  year: string;
  month: string;
  announcedMonth: string;
};

const FIRST_PRESET = JAVANESE_STARTS_PRESETS[0]!;

export const presetNamed = (
  id: string | undefined,
): JavaneseStartsPreset | undefined =>
  JAVANESE_STARTS_PRESETS.find((p) => p.id === id);

export const presetState = (
  preset: JavaneseStartsPreset,
): JavaneseStartsState => ({
  year: preset.year === null ? null : String(preset.year),
  month: preset.month,
  criterion: { example: preset.example },
  announced: preset.announced,
  announcedMonth: preset.month,
  readers: null,
});

export const inputOf = (state: FilledState): JavaneseStartsInput => ({
  year: state.year,
  month: state.month,
  criterion: state.criterion,
  announced: state.announced,
  announcedMonth: state.announcedMonth,
});

/** Whether the args seed anything. */
export const isSeeded = (args: JavaneseMonthStartsArgs): boolean =>
  Object.values(args).some((v) => v !== undefined);

const monthCode = (text: string | undefined): string | undefined => {
  const code = text?.toUpperCase();
  return code !== undefined && MONTH_CODES.includes(code) ? code : undefined;
};

/** Seed arguments as controls. `announced` belongs to `announcedMonth`, or to the month shown. */
export function readArgs(args: JavaneseMonthStartsArgs): JavaneseStartsState {
  const state = presetState(presetNamed(args.preset) ?? FIRST_PRESET);
  if (args.year !== undefined) state.year = typedText(args.year, "");
  state.criterion = criterionArgs(args, OPENING_EXAMPLE);
  state.month = monthCode(args.month) ?? state.month;
  if (args.announced !== undefined) state.announced = args.announced;
  state.announcedMonth = monthCode(args.announcedMonth) ?? state.month;
  return state;
}

/**
 * The state with its year and month: those of the reader's date where the state has none. A date
 * neither count reads leaves the year empty.
 */
export function filled(
  lib: JavaneseLib,
  state: JavaneseStartsState,
): FilledState {
  const today = readersDate();
  const year = readersJavaneseYear(lib, today);
  const found = readEach(lib, today).find((row) => row.date !== null);
  const readers = {
    year: year === null ? "" : String(year),
    month: found?.date?.monthCode ?? DEFAULT_MONTH,
  };
  const month = state.month ?? readers.month;
  return {
    ...state,
    readers,
    year: state.year ?? readers.year,
    month,
    announcedMonth: state.announcedMonth ?? month,
  };
}

/** The preset whose year, rule and typed start the state shows. The page shown is not asked. */
const literalPreset = (
  state: JavaneseStartsState,
): JavaneseStartsPreset | undefined =>
  isOwnCriterion(state.criterion, OPENING_EXAMPLE)
    ? undefined
    : JAVANESE_STARTS_PRESETS.find((p) => {
        const year = p.year === null ? state.readers?.year : String(p.year);
        return (
          year === state.year &&
          p.announced === state.announced &&
          (p.announced === "" || p.month === state.announcedMonth)
        );
      });

export const matchPreset = (state: JavaneseStartsState): string =>
  literalPreset(state)?.id ?? CUSTOM_PRESET_ID;

/**
 * The permalink payload: the preset while the state shows one, else the year, the month, the typed
 * start where there is one, and the rule's own keys.
 */
export function permalinkOf(
  state: JavaneseStartsState,
): Record<string, unknown> {
  const hit = literalPreset(state);
  if (hit) {
    const own = hit.month ?? state.readers?.month;
    return {
      preset: hit.id,
      ...(state.month === own ? {} : { month: state.month }),
    };
  }
  return {
    year: state.year ?? "",
    month: state.month,
    ...(state.announced === ""
      ? {}
      : {
          announced: state.announced,
          announcedMonth: state.announcedMonth,
        }),
    ...criterionKeys(state.criterion, OPENING_EXAMPLE),
  };
}
