/**
 * Announced Month Start's controls as state: the month, the dates typed for it and the criterion;
 * the presets, the seed arguments and the permalink.
 *
 * No DOM. The WebMCP tool and the mount call the same functions. A link and the chat carry the same
 * flat keys.
 */
import {
  ANNOUNCED_PRESETS,
  type AnnouncedPreset,
} from "~/data/announced-month-start-presets";
import { CRESCENT_EXAMPLES } from "~/data/crescent-examples";
import type { AnnouncedInput } from "./announced-month-start";
import { CRESCENT_FIELDS, type CrescentState } from "./crescent-fields";
import { MONTH_CODES } from "./crescent-month-starts";
import { changedKeys, exampleOf } from "./crescent-state";
import { typedText } from "./year-input";

export const CUSTOM_PRESET_ID = "custom";

export interface AnnouncedMonthStartArgs extends CrescentState {
  preset?: string;
  year?: number | string;
  month?: string;
  announced?: string;
  before?: string;
}

const FIRST_PRESET = ANNOUNCED_PRESETS[0]!;
const START_FROM = CRESCENT_EXAMPLES[0]!.id;

export const presetState = (preset: AnnouncedPreset): AnnouncedInput => ({
  year: String(preset.year),
  month: preset.month,
  announced: preset.announced,
  before: preset.before,
  criterion: { example: START_FROM },
});

/** Whether the args seed anything. */
export const isSeeded = (args: AnnouncedMonthStartArgs): boolean =>
  Object.values(args).some((v) => v !== undefined);

/** Seed arguments as controls. A `before` key, even an empty one, turns its switch on. */
export function readArgs(args: AnnouncedMonthStartArgs): AnnouncedInput {
  const state = presetState(
    ANNOUNCED_PRESETS.find((p) => p.id === args.preset) ?? FIRST_PRESET,
  );
  if (args.year !== undefined) state.year = typedText(args.year, "");
  const month = args.month?.toUpperCase();
  if (month !== undefined && MONTH_CODES.includes(month)) state.month = month;
  if (args.announced !== undefined) state.announced = args.announced;
  if (args.before !== undefined) state.before = args.before;
  const criterion: CrescentState = { example: args.example ?? START_FROM };
  for (const field of CRESCENT_FIELDS) {
    if (args[field] !== undefined) criterion[field] = args[field];
  }
  state.criterion = criterion;
  return state;
}

const isOwnCriterion = (criterion: CrescentState): boolean =>
  exampleOf(criterion).id !== START_FROM ||
  Object.keys(changedKeys(criterion)).some((key) => key !== "example");

const presetOf = (state: AnnouncedInput): AnnouncedPreset | undefined =>
  isOwnCriterion(state.criterion)
    ? undefined
    : ANNOUNCED_PRESETS.find((p) => {
        const hit = presetState(p);
        return (
          hit.year === state.year &&
          hit.month === state.month &&
          hit.announced === state.announced &&
          hit.before === state.before
        );
      });

export const matchPreset = (state: AnnouncedInput): string =>
  presetOf(state)?.id ?? CUSTOM_PRESET_ID;

/** The permalink payload: the preset while the state shows one, else every control's key. */
export function permalinkOf(state: AnnouncedInput): Record<string, unknown> {
  const hit = presetOf(state);
  if (hit) return { preset: hit.id };
  return {
    year: state.year,
    month: state.month,
    announced: state.announced,
    ...(state.before === null ? {} : { before: state.before }),
    ...(isOwnCriterion(state.criterion)
      ? {
          ...changedKeys(state.criterion),
          example: exampleOf(state.criterion).id,
        }
      : {}),
  };
}
