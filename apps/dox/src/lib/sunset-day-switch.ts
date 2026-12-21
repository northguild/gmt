/**
 * The Sunset Day Switch's controls as state: the moment and the sunset time as typed, the presets,
 * the seed arguments and the permalink. `sunset-day-switch-read.ts` reads a state with the library.
 *
 * No DOM. The WebMCP tool and the mount call the same functions.
 */
import {
  SUNSET_PRESETS,
  type SunsetPreset,
} from "~/data/sunset-day-switch-presets";

export { SUNSET_PRESETS } from "~/data/sunset-day-switch-presets";

export const CUSTOM_PRESET_ID = "custom";

/** The most characters either field takes, and the widest the permalink keeps. */
export const MOMENT_MAX = 96;
export const SUNSET_MAX = 16;

export interface SunsetState {
  /** A zoned date-time as typed. */
  moment: string;
  /** `HH:MM` as typed; empty until the reader gives one. */
  sunset: string;
}

export interface SunsetDaySwitchArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  moment?: string;
  sunset?: string;
}

const FIRST_PRESET = SUNSET_PRESETS[0]!;

export const presetState = (preset: SunsetPreset): SunsetState => ({
  moment: preset.moment,
  sunset: preset.sunset,
});

/** Whether the args seed anything; an empty `sunset` is a seed, it clears the field. */
export function isSeeded(args: SunsetDaySwitchArgs): boolean {
  return Object.values(args).some((v) => v !== undefined);
}

/**
 * Seed arguments as controls. A moment with no sunset opens with the sunset empty: the tool
 * never supplies a sunset time. A moment is kept as given, so one with no zone is refused here
 * the way the field refuses it.
 */
export function readArgs(args: SunsetDaySwitchArgs): SunsetState {
  const named = SUNSET_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? FIRST_PRESET);
  if (args.moment !== undefined) {
    state.moment = args.moment;
    state.sunset = "";
  }
  if (args.sunset !== undefined) state.sunset = args.sunset.trim();
  return state;
}

/** The preset the state matches, or `custom`. */
export function matchPreset(state: SunsetState): string {
  const hit = SUNSET_PRESETS.find(
    (p) => p.moment === state.moment && p.sunset === state.sunset,
  );
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `{ preset }` alone while the state matches one, else the values. */
export function permalinkOf(state: SunsetState): Record<string, unknown> {
  const preset = matchPreset(state);
  return preset === CUSTOM_PRESET_ID
    ? { moment: state.moment, sunset: state.sunset }
    : { preset };
}
