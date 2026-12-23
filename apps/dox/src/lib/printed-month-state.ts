/**
 * The controls of a tool on one printed month, as state: the calendar, the year as typed, the month
 * code and a number for the day, with the tool's presets, its seed arguments and its permalink.
 * Skipped and Repeated Days and Almanac Year Grid each pass their own presets.
 *
 * No DOM. The WebMCP tools and the mounts call the same functions.
 */
import { PRINTED_DAY_IDS, type PrintedDayId } from "./printed-days";
import { typedText } from "./year-input";

export const CUSTOM_PRESET_ID = "custom";

export interface PrintedMonthInput {
  calendar: PrintedDayId;
  year: string;
  month: string;
  /** What the tool's day slider counts: a civil day of the month, or a printed number. */
  day: string;
}

export interface PrintedMonthArgs {
  /** A preset id, from a permalink or the chat. */
  preset?: string;
  calendar?: string;
  year?: number | string;
  month?: string;
  day?: number | string;
}

export interface PrintedMonthPreset {
  id: string;
  label: string;
  description: string;
  input: {
    calendar: PrintedDayId;
    year: number;
    month: string;
    day: number;
  };
}

/** A tool's presets: the first is what it opens on. */
export type PrintedMonthPresets = readonly PrintedMonthPreset[];

/** The state a preset opens on. */
export const presetState = ({
  input,
}: PrintedMonthPreset): PrintedMonthInput => ({
  calendar: input.calendar,
  year: String(input.year),
  month: input.month,
  day: String(input.day),
});

/** Whether the args seed anything. */
export const isSeeded = (args: PrintedMonthArgs): boolean =>
  Object.values(args).some((v) => v !== undefined && v !== "");

/** The preset the state matches, or `custom`. */
export function matchPreset(
  presets: PrintedMonthPresets,
  state: PrintedMonthInput,
): string {
  const hit = presets.find((p) => {
    const made = presetState(p);
    return (
      made.calendar === state.calendar &&
      made.year === state.year &&
      made.month === state.month &&
      made.day === state.day
    );
  });
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** One tool's arguments and permalink, over its own presets. */
export function printedMonthState(presets: PrintedMonthPresets) {
  const match = (state: PrintedMonthInput): string =>
    matchPreset(presets, state);
  return {
    matchPreset: match,

    /**
     * Seed arguments as controls. Text that is no integer is kept, so a link can carry what it was
     * copied from and the reading refuses it.
     */
    readArgs(args: PrintedMonthArgs): PrintedMonthInput {
      const named = presets.find((p) => p.id === args.preset);
      const state = presetState(named ?? presets[0]!);
      state.calendar =
        PRINTED_DAY_IDS.find((id) => id === args.calendar) ?? state.calendar;
      state.year = typedText(args.year, state.year);
      if (typeof args.month === "string" && args.month !== "") {
        state.month = args.month.trim().toUpperCase();
      }
      state.day = typedText(args.day, state.day);
      return state;
    },

    /** The permalink payload: `{ preset }` alone while the state matches one, else the four values. */
    permalinkOf(state: PrintedMonthInput): Record<string, unknown> {
      const preset = match(state);
      return preset === CUSTOM_PRESET_ID ? { ...state } : { preset };
    },
  };
}
