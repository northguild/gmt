/**
 * Crescent Threshold Map's controls as state: the month, the place and the pair; the presets, the
 * seed arguments and the permalink.
 *
 * No DOM. The WebMCP tool and the mount call the same functions. A link and the chat carry the same
 * flat keys.
 */
import { CRESCENT_EXAMPLES } from "~/data/crescent-examples";
import {
  THRESHOLD_PRESETS,
  type ThresholdPreset,
} from "~/data/crescent-threshold-map-presets";
import type { CrescentState } from "./crescent-fields";
import { MONTH_CODES } from "./crescent-month-starts";
import {
  changedKeys,
  criterionArgs,
  criterionKeys,
  exampleOf,
} from "./crescent-state";
import type { ThresholdInput } from "./crescent-threshold-map";
import { typedText } from "./year-input";

export const CUSTOM_PRESET_ID = "custom";

/** The examples that read one place; the map has no meaning for a search of the whole Earth. */
export const PLACE_EXAMPLES = CRESCENT_EXAMPLES.filter(
  (example) => example.criterion.kind === "place",
);

export interface CrescentThresholdMapArgs extends CrescentState {
  preset?: string;
  year?: number | string;
  month?: string;
}

const FIRST_PRESET = THRESHOLD_PRESETS[0]!;

export const presetState = (preset: ThresholdPreset): ThresholdInput => ({
  year: String(preset.year),
  month: preset.month,
  criterion: { ...preset.criterion },
});

/** Whether the args seed anything. */
export const isSeeded = (args: CrescentThresholdMapArgs): boolean =>
  Object.values(args).some((v) => v !== undefined);

/** A state with an example the map can read: the opening one in place of any other. */
const placed = (criterion: CrescentState): CrescentState =>
  PLACE_EXAMPLES.some((example) => example.id === criterion.example)
    ? criterion
    : { ...criterion, example: PLACE_EXAMPLES[0]!.id };

/** Seed arguments as controls: the preset, with each key that was given put over it. */
export function readArgs(args: CrescentThresholdMapArgs): ThresholdInput {
  const state = presetState(
    THRESHOLD_PRESETS.find((p) => p.id === args.preset) ?? FIRST_PRESET,
  );
  if (args.year !== undefined) state.year = typedText(args.year, "");
  const month = args.month?.toUpperCase();
  if (month !== undefined && MONTH_CODES.includes(month)) state.month = month;
  const { example, ...typed } = criterionArgs(args);
  state.criterion = placed(
    args.example === undefined || args.example === state.criterion.example
      ? { ...state.criterion, ...typed }
      : { example, ...typed },
  );
  return state;
}

/** A criterion as what it changes, so that two ways of writing it compare as one. */
const written = (criterion: CrescentState): string =>
  JSON.stringify([
    exampleOf(criterion).id,
    Object.entries(changedKeys(criterion))
      .filter(([key]) => key !== "example")
      .sort(([a], [b]) => a.localeCompare(b)),
  ]);

const presetOf = (state: ThresholdInput): ThresholdPreset | undefined =>
  THRESHOLD_PRESETS.find(
    (preset) =>
      String(preset.year) === state.year &&
      preset.month === state.month &&
      written({ ...preset.criterion }) === written(state.criterion),
  );

export const matchPreset = (state: ThresholdInput): string =>
  presetOf(state)?.id ?? CUSTOM_PRESET_ID;

/** The permalink payload: the preset while the state shows one, else every control's key. */
export function permalinkOf(state: ThresholdInput): Record<string, unknown> {
  const hit = presetOf(state);
  if (hit) return { preset: hit.id };
  return {
    year: state.year,
    month: state.month,
    ...criterionKeys(state.criterion),
  };
}
