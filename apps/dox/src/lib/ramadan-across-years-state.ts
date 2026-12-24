/**
 * Ramadan Across Years' controls as state: the first year as typed, the year whose page shows and
 * the rule that computes; the presets, the seed arguments and the permalink.
 *
 * No DOM. The WebMCP tool and the mount call the same functions. A link and the chat carry the same
 * flat keys.
 */
import {
  RAMADAN_PRESETS,
  type RamadanPreset,
} from "~/data/ramadan-across-years-presets";
import { readersCrescentYear } from "./crescent-calls";
import type { CrescentState } from "./crescent-fields";
import type { CrescentLib } from "./crescent-lib";
import {
  criterionArgs,
  criterionKeys,
  exampleOf,
  isChanged,
} from "./crescent-state";
import type { RamadanInput } from "./ramadan-across-years";
import { readersDate, typedText } from "./year-input";

export const CUSTOM_PRESET_ID = "custom";

export interface RamadanState {
  /** The first year as typed; `null` until the reader's own year has been asked for. */
  firstYear: string | null;
  /** The year whose page shows; `""` is the first of the eight. */
  year: string;
  criterion: CrescentState;
  /** The crescent year of the reader's date, once asked for. */
  readersYear: string | null;
}

/** A state whose first year is known. */
export type FilledState = RamadanState & { firstYear: string };

export interface RamadanAcrossYearsArgs extends CrescentState {
  preset?: string;
  firstYear?: number | string;
  year?: number | string;
}

const FIRST_PRESET = RAMADAN_PRESETS[0]!;

export const presetState = (preset: RamadanPreset): RamadanState => ({
  firstYear: preset.firstYear === null ? null : String(preset.firstYear),
  year: "",
  criterion: { example: preset.example },
  readersYear: null,
});

export const inputOf = (state: FilledState): RamadanInput => ({
  firstYear: state.firstYear,
  criterion: state.criterion,
  today: readersDate(),
});

/** Whether the args seed anything. */
export const isSeeded = (args: RamadanAcrossYearsArgs): boolean =>
  Object.values(args).some((v) => v !== undefined);

/** Seed arguments as controls. A rule given without a preset replaces the preset's. */
export function readArgs(args: RamadanAcrossYearsArgs): RamadanState {
  const preset =
    RAMADAN_PRESETS.find((p) => p.id === args.preset) ?? FIRST_PRESET;
  const state = presetState(preset);
  if (args.firstYear !== undefined) {
    state.firstYear = typedText(args.firstYear, "");
  }
  if (args.year !== undefined) state.year = typedText(args.year, "");
  state.criterion = criterionArgs({
    ...args,
    example: args.example ?? preset.example,
  });
  return state;
}

/** The state with its first year: the reader's own crescent year where it has none. */
export function filled(
  lib: Pick<CrescentLib, "crescent">,
  state: RamadanState,
): FilledState {
  const readersYear = readersCrescentYear(lib);
  return { ...state, readersYear, firstYear: state.firstYear ?? readersYear };
}

/** The preset whose years and rule the state shows; a typed value makes it none. */
const presetOf = (state: RamadanState): RamadanPreset | undefined =>
  isChanged(state.criterion)
    ? undefined
    : RAMADAN_PRESETS.find((p) => {
        const year = presetState(p).firstYear ?? state.readersYear;
        return (
          year === state.firstYear &&
          p.example === exampleOf(state.criterion).id
        );
      });

export const matchPreset = (state: RamadanState): string =>
  presetOf(state)?.id ?? CUSTOM_PRESET_ID;

/**
 * The permalink payload: the preset while the state shows one, else the first year and the rule's
 * changed keys. The open page is written when it is not the first year.
 */
export function permalinkOf(state: RamadanState): Record<string, unknown> {
  const page =
    state.year === "" || state.year === state.firstYear
      ? {}
      : { year: state.year };
  const hit = presetOf(state);
  if (hit) return { preset: hit.id, ...page };
  return {
    firstYear: state.firstYear ?? "",
    ...page,
    ...criterionKeys(state.criterion),
  };
}
