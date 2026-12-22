/**
 * Lent Window Across Years' controls as state: the first year, the chosen year and the two lunar
 * dates as typed, the presets, the seed arguments and the permalink. `lent-window.ts` reads the
 * library.
 *
 * No DOM. The WebMCP tool and the mount call the same functions. A permalink carries only flat
 * strings; the chat's `start` and `end` objects are read the same as the flat keys.
 */
import { LENT_PRESETS, type LentPreset } from "~/data/lent-window-presets";
import type { LentInput } from "./lent-window";
import { typedText } from "./year-input";

export { LENT_PRESETS } from "~/data/lent-window-presets";

export const CUSTOM_PRESET_ID = "custom";

export interface LentState {
  /** The first year as typed; any text is passed to the library, which judges it. */
  firstYear: string;
  /** The chosen year as typed. */
  chosen: string;
  startMonth: string;
  startDay: string;
  endMonth: string;
  endDay: string;
}

interface LentDateArg {
  monthCode?: string;
  day?: number | string;
}

export interface LentWindowArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  firstYear?: number | string;
  year?: number | string;
  /** The chat's two dates. */
  start?: LentDateArg;
  end?: LentDateArg;
  /** The same dates as a permalink writes them. */
  startMonth?: string;
  startDay?: number | string;
  endMonth?: string;
  endDay?: number | string;
}

const FIRST_PRESET = LENT_PRESETS[0]!;

export const presetState = (preset: LentPreset): LentState => ({
  firstYear: String(preset.firstYear),
  chosen: String(preset.chosen),
  startMonth: preset.start.monthCode,
  startDay: String(preset.start.day),
  endMonth: preset.end.monthCode,
  endDay: String(preset.end.day),
});

/** Whether the args seed anything. */
export function isSeeded(args: LentWindowArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

const codeText = (value: unknown, fallback: string): string =>
  typeof value === "string" && value.trim() !== ""
    ? value.trim().toUpperCase()
    : fallback;

/**
 * Seed arguments as controls. A year or day as text that is no integer is kept, so a link can carry
 * what it was copied from and the reading refuses it.
 */
export function readArgs(args: LentWindowArgs): LentState {
  const named = LENT_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? FIRST_PRESET);
  state.firstYear = typedText(args.firstYear, state.firstYear);
  state.chosen = typedText(args.year, state.chosen);
  state.startMonth = codeText(
    args.start?.monthCode ?? args.startMonth,
    state.startMonth,
  );
  state.startDay = typedText(args.start?.day ?? args.startDay, state.startDay);
  state.endMonth = codeText(
    args.end?.monthCode ?? args.endMonth,
    state.endMonth,
  );
  state.endDay = typedText(args.end?.day ?? args.endDay, state.endDay);
  return state;
}

/** The narrow input the facts read. */
export const inputOf = (state: LentState): LentInput => ({
  firstYear: state.firstYear,
  start: { monthCode: state.startMonth, day: state.startDay },
  end: { monthCode: state.endMonth, day: state.endDay },
});

const literalPreset = (state: LentState): LentPreset | undefined =>
  LENT_PRESETS.find((p) => {
    const hit = presetState(p);
    return (Object.keys(hit) as (keyof LentState)[]).every(
      (key) => hit[key] === state[key],
    );
  });

/** The preset the state matches, or `custom`. */
export const matchPreset = (state: LentState): string =>
  literalPreset(state)?.id ?? CUSTOM_PRESET_ID;

/** The permalink payload: `{ preset }` alone while the state matches one, else flat strings. */
export function permalinkOf(state: LentState): Record<string, unknown> {
  const hit = literalPreset(state);
  return hit
    ? { preset: hit.id }
    : {
        firstYear: state.firstYear,
        year: state.chosen,
        startMonth: state.startMonth,
        startDay: state.startDay,
        endMonth: state.endMonth,
        endDay: state.endDay,
      };
}
