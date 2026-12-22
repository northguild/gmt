/**
 * Waxing and Waning Dates' controls as state: the direction, the fortnight as typed, the ISO date
 * as typed, the presets, the seed arguments and the permalink. `waxing-and-waning-dates.ts` reads
 * a state with the library.
 *
 * No DOM. The WebMCP tool and the mount call the same functions.
 */
import {
  FORTNIGHT_PRESETS,
  type FortnightPreset,
} from "~/data/waxing-and-waning-dates-presets";
import type { FortnightInput, Half } from "./waxing-and-waning-dates";
import { typedText } from "./year-input";

export { FORTNIGHT_PRESETS } from "~/data/waxing-and-waning-dates-presets";

export const CUSTOM_PRESET_ID = "custom";

export type Direction = "fortnight" | "iso";

export interface FortnightState {
  from: Direction;
  /** The lunar year as typed: any text is passed to the library, which judges it. */
  year: string;
  monthCode: string;
  half: Half;
  fortnightDay: string;
  /** The ISO date as typed. */
  date: string;
}

export interface WaxingAndWaningDatesArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  from?: string;
  year?: number | string;
  monthCode?: string;
  half?: string;
  fortnightDay?: number | string;
  date?: string;
}

const FIRST_PRESET = FORTNIGHT_PRESETS[0]!;

/** The state a preset opens on; the half of the fields a preset does not use keeps the first preset's. */
export function presetState(preset: FortnightPreset): FortnightState {
  const first = FIRST_PRESET.input;
  const base: FortnightState =
    first.from === "fortnight"
      ? {
          from: "fortnight",
          year: String(first.year),
          monthCode: first.monthCode,
          half: first.half,
          fortnightDay: String(first.fortnightDay),
          date: "",
        }
      : {
          from: "iso",
          year: "",
          monthCode: "",
          half: "waxing",
          fortnightDay: "",
          date: first.date,
        };
  const { input } = preset;
  return input.from === "fortnight"
    ? {
        ...base,
        from: "fortnight",
        year: String(input.year),
        monthCode: input.monthCode,
        half: input.half,
        fortnightDay: String(input.fortnightDay),
      }
    : { ...base, from: "iso", date: input.date };
}

/** Whether the args seed anything. */
export function isSeeded(args: WaxingAndWaningDatesArgs): boolean {
  return Object.values(args).some((v) => v !== undefined && v !== "");
}

const isDirection = (v: unknown): v is Direction =>
  v === "fortnight" || v === "iso";
const isHalf = (v: unknown): v is Half => v === "waxing" || v === "waning";

/**
 * Seed arguments as controls. Text that is no integer is kept, so a link can carry what it was
 * copied from and the reading refuses it.
 */
export function readArgs(args: WaxingAndWaningDatesArgs): FortnightState {
  const named = FORTNIGHT_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? FIRST_PRESET);
  if (isDirection(args.from)) state.from = args.from;
  state.year = typedText(args.year, state.year);
  if (typeof args.monthCode === "string" && args.monthCode !== "") {
    state.monthCode = args.monthCode.trim().toUpperCase();
  }
  if (isHalf(args.half)) state.half = args.half;
  state.fortnightDay = typedText(args.fortnightDay, state.fortnightDay);
  if (typeof args.date === "string" && args.date !== "") {
    state.date = args.date.trim();
  }
  return state;
}

/** The narrow input the facts read: only the fields of the chosen direction. */
export function inputOf(state: FortnightState): FortnightInput {
  return state.from === "iso"
    ? { from: "iso", date: state.date }
    : {
        from: "fortnight",
        year: state.year,
        monthCode: state.monthCode,
        half: state.half,
        fortnightDay: state.fortnightDay,
      };
}

/** The preset the state matches, or `custom`. */
export function matchPreset(state: FortnightState): string {
  const hit = FORTNIGHT_PRESETS.find((p) => {
    const { input } = p;
    return input.from === "iso"
      ? state.from === "iso" && state.date === input.date
      : state.from === "fortnight" &&
          state.year === String(input.year) &&
          state.monthCode === input.monthCode &&
          state.half === input.half &&
          state.fortnightDay === String(input.fortnightDay);
  });
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `{ preset }` alone while the state matches one, else the chosen direction's values. */
export function permalinkOf(state: FortnightState): Record<string, unknown> {
  const preset = matchPreset(state);
  if (preset !== CUSTOM_PRESET_ID) return { preset };
  return state.from === "iso"
    ? { from: "iso", date: state.date }
    : {
        from: "fortnight",
        year: state.year,
        monthCode: state.monthCode,
        half: state.half,
        fortnightDay: state.fortnightDay,
      };
}
