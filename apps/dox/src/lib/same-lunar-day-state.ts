/**
 * Same Lunar Day Every Month's controls as state: the calendar, the start date and the overflow,
 * the presets, the seed arguments and the permalink. `same-lunar-day.ts` reads a state with the
 * library.
 *
 * A preset names a lunar date, so its ISO start is the library's build of it (`startText`); a
 * state holds `null` until the reader, a link or the chat names a date of their own. No DOM. The
 * WebMCP tool and the mount call the same functions.
 */
import {
  SAME_LUNAR_DAY_PRESETS,
  type SameLunarDayPreset,
} from "~/data/same-lunar-day-presets";
import {
  CALENDRICAL_CALENDARS,
  type CalendricalRow,
} from "./calendrical-calendars";
import type { CalendricalLib, Overflow } from "./calendrical-lib";
import type { PrintedDayId, SameDayInput } from "./same-lunar-day";

export { SAME_LUNAR_DAY_PRESETS } from "~/data/same-lunar-day-presets";

export const CUSTOM_PRESET_ID = "custom";

const PRINTED_DAY_ROWS = CALENDRICAL_CALENDARS.filter(
  (row): row is Extract<CalendricalRow, { id: PrintedDayId }> =>
    row.kind === "lunisolarPrintedDay",
);

export const PRINTED_DAY_CHOICES = PRINTED_DAY_ROWS.map(({ id, label }) => ({
  value: id,
  label,
}));

export interface SameDayState {
  preset: string;
  calendar: PrintedDayId;
  /** The ISO start as typed; `null` is the preset's own date, not yet built. */
  start: string | null;
  overflow: Overflow;
}

export interface SameLunarDayArgs {
  /** A preset id, from a permalink or the chat. */
  preset?: string;
  calendar?: string;
  start?: string;
  overflow?: string;
}

const FIRST_PRESET = SAME_LUNAR_DAY_PRESETS[0]!;
const TODAY_PRESET = SAME_LUNAR_DAY_PRESETS.find((p) => p.start === null)!;

const presetOf = (id: string): SameLunarDayPreset | undefined =>
  SAME_LUNAR_DAY_PRESETS.find((p) => p.id === id);

export const presetState = (
  preset: SameLunarDayPreset,
  overflow: Overflow = "constrain",
): SameDayState => ({
  preset: preset.id,
  calendar: preset.calendar,
  start: null,
  overflow,
});

export const printedDayId = (value: unknown): PrintedDayId | undefined =>
  PRINTED_DAY_ROWS.find((row) => row.id === value)?.id;

/** Whether the args seed anything. */
export function isSeeded(args: SameLunarDayArgs): boolean {
  return Object.values(args).some((v) => v !== undefined);
}

/**
 * Seed arguments as controls. A start of the caller's own leaves the presets; a calendar with no
 * start and no preset opens on the reader's today in that calendar.
 */
export function readArgs(args: SameLunarDayArgs): SameDayState {
  const overflow = args.overflow === "reject" ? "reject" : "constrain";
  const named = presetOf(args.preset ?? "");
  const calendar = printedDayId(args.calendar);
  if (typeof args.start !== "string") {
    if (named !== undefined) return presetState(named, overflow);
    return calendar === undefined
      ? presetState(FIRST_PRESET, overflow)
      : { ...presetState(TODAY_PRESET, overflow), calendar };
  }
  return {
    preset: CUSTOM_PRESET_ID,
    calendar: calendar ?? (named ?? FIRST_PRESET).calendar,
    start: args.start.trim(),
    overflow,
  };
}

/**
 * The ISO start of `state`: the typed text, or the library's build of the preset's lunar date.
 * `today` is the reader's date.
 */
export function startText(
  lib: CalendricalLib,
  state: SameDayState,
  today: string,
): string {
  if (state.start !== null) return state.start;
  const lunar = presetOf(state.preset)?.start;
  return lunar
    ? lib.adapters[state.calendar].buildFromYear(
        lunar.year,
        lunar.monthCode,
        lunar.day,
        lunar.repeatedDay,
      ).result
    : today;
}

/** The narrow input the facts read. */
export const inputOf = (
  lib: CalendricalLib,
  state: SameDayState,
  today: string,
): SameDayInput => ({
  calendar: state.calendar,
  start: startText(lib, state, today),
  overflow: state.overflow,
});

/** The permalink payload: a preset by its id, else the flat strings. */
export function permalinkOf(state: SameDayState): Record<string, unknown> {
  const overflow =
    state.overflow === "reject" ? { overflow: state.overflow } : {};
  if (state.start === null) {
    return presetOf(state.preset)?.calendar === state.calendar
      ? { preset: state.preset, ...overflow }
      : { calendar: state.calendar, ...overflow };
  }
  return { calendar: state.calendar, start: state.start, ...overflow };
}
