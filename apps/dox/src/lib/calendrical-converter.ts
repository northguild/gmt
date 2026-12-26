/**
 * Pure facts for the Calendrical Converter.
 *
 * The reader gives an ISO date and a locale. For each calendar Temporal has no id for, the tool
 * reads the date's fields, writes it as text in the locale and builds it back from its fields.
 * Every string is a library result (`calendrical-lib.ts` returns `{ call, result }`); this
 * module holds the state, the arguments a link or the chat can seed, and `converterFacts`,
 * which the mount and the WebMCP tool both call.
 *
 * No DOM. The module holds no month name, no month code and no era table: a calendar is a row
 * of the registry, and a calendar that does not read a date the library accepted is a correct
 * answer, `refused`, never NO SIGNAL.
 */
import {
  CALENDRICAL_CALENDARS,
  SAMPLE_DATES,
  unhandledKind,
  type CalendricalId,
} from "./calendrical-calendars";
import { CALENDRICAL_KINDS, type CalendricalKind } from "./calendrical-kinds";
import {
  type CalendricalCall,
  type CalendricalLib,
  type FieldReading,
} from "./calendrical-lib";
import {
  CALENDRICAL_PRESETS,
  type CalendricalPreset,
} from "~/data/calendrical-converter-presets";
import { localeList } from "./curated-timezones";
import {
  LONG_OPTIONS,
  isoText,
  readingResult,
  sampleTexts,
} from "./calendrical-text";
import { readersYear } from "./year-input";

export { CALENDRICAL_PRESETS } from "~/data/calendrical-converter-presets";

export const CUSTOM_PRESET_ID = "custom";

// ---------------------------------------------------------------------------
// State and arguments
// ---------------------------------------------------------------------------

export interface ConverterState {
  /** The text typed: anything is passed to the library, which judges it. */
  date: string;
  locale: string;
}

export interface CalendricalConverterArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  date?: string;
  locale?: string;
}

/** A preset's ISO date: its own, or 1 January of the year the reader's clock shows. */
export function presetDate(preset: CalendricalPreset): string {
  return preset.date ?? `${String(readersYear()).padStart(4, "0")}-01-01`;
}

export function presetState(preset: CalendricalPreset): ConverterState {
  return { date: presetDate(preset), locale: preset.locale };
}

const FIRST_PRESET = CALENDRICAL_PRESETS[0]!;

/** Whether the args seed anything. */
export function isSeeded(args: CalendricalConverterArgs): boolean {
  return Object.values(args).some((v) => v !== undefined);
}

/**
 * Seed arguments as controls. A date is kept as typed, so a link can carry a cleared field or a
 * date the library refuses.
 */
export function readArgs(args: CalendricalConverterArgs): ConverterState {
  const named = CALENDRICAL_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? FIRST_PRESET);
  if (args.date !== undefined) state.date = args.date;
  if (args.locale !== undefined && args.locale !== "")
    state.locale = args.locale;
  return state;
}

/** The preset the controls match, or `custom`. */
export function matchPreset(state: ConverterState): string {
  const hit = CALENDRICAL_PRESETS.find((p) => {
    const want = presetState(p);
    return want.date === state.date && want.locale === state.locale;
  });
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `{ preset }` alone while the state matches one, else the two values. */
export function permalinkOf(state: ConverterState): Record<string, unknown> {
  const preset = matchPreset(state);
  if (preset !== CUSTOM_PRESET_ID) return { preset };
  return { date: state.date, locale: state.locale };
}

/** The locale options: the presets' regionless locales, then the converter list, then the state's. */
export function localeOptions(current: string): string[] {
  return localeList(
    current,
    CALENDRICAL_PRESETS.map((p) => p.locale),
  );
}

// ---------------------------------------------------------------------------
// The facts
// ---------------------------------------------------------------------------

/** What a calendar's date reads, whatever its kind. */
interface ReadFacts {
  id: CalendricalId;
  kind: "read";
  fields: readonly FieldReading[];
  back: readonly CalendricalCall[];
  /** Whether every date built back from the fields is the date typed. */
  backMatches: boolean;
}

export type CalendarFacts =
  | (ReadFacts & {
      /** A calendar with a format function also writes the date as text. */
      calendarKind: "gregoryMonth";
      text: CalendricalCall;
    })
  | (ReadFacts & {
      calendarKind:
        | "fixedMonth"
        | "solarMonth"
        | "lunisolarMonth"
        | "lunisolarFortnight"
        | "buddhistFortnight"
        | "lunisolarPrintedDay";
    })
  | {
      id: CalendricalId;
      /** In range for the ISO calendar, out of range for this one: a correct answer. */
      kind: "refused";
      call: string;
    };

export type ConverterFacts =
  | { kind: "refused"; calls: readonly CalendricalCall[] }
  | {
      kind: "read";
      /** The reference: the ISO date written in the locale by the plain `formatDate`. */
      iso: CalendricalCall;
      calendars: readonly CalendarFacts[];
      calls: readonly CalendricalCall[];
    };

/**
 * What the date is in every calendar of the registry. `refused` only when the plain `formatDate`
 * refuses the date: no check is written on the site. One calendar with no date there is a
 * `refused` row, not a refused tool.
 */
export function converterFacts(
  lib: CalendricalLib,
  state: ConverterState,
): ConverterFacts {
  const iso = isoText(lib, state.date, state.locale);
  if (iso.result === "") return { kind: "refused", calls: [iso] };
  const calls: CalendricalCall[] = [iso];
  const calendars = CALENDRICAL_CALENDARS.map(({ id }): CalendarFacts => {
    const adapter = lib.adapters[id];
    const reading = adapter.read(state.date);
    if (reading.kind === "refused") {
      calls.push({ call: reading.call, result: "" });
      return { id, kind: "refused", call: reading.call };
    }
    const back = adapter.buildBack(state.date);
    const read: ReadFacts = {
      id,
      kind: "read",
      fields: reading.fields,
      back,
      backMatches: back.every((b) => b.result === state.date),
    };
    calls.push({
      call: reading.call,
      result: readingResult(reading.fields),
    });
    switch (adapter.kind) {
      case "gregoryMonth": {
        const text = adapter.format(state.date, state.locale, LONG_OPTIONS);
        calls.push(text, ...back);
        return { ...read, calendarKind: "gregoryMonth", text };
      }
      case "fixedMonth":
      case "solarMonth":
      case "lunisolarMonth":
      case "lunisolarFortnight":
      case "buddhistFortnight":
      case "lunisolarPrintedDay":
        calls.push(...back);
        return { ...read, calendarKind: adapter.kind };
      default:
        return unhandledKind(adapter);
    }
  });
  return { kind: "read", iso, calendars, calls };
}

/** The calls a calendar of `kind` prints: the reading, a text if the kind has one, each build back. */
function callsOfKind(kind: CalendricalKind): number {
  const back = CALENDRICAL_KINDS[kind].back.length;
  switch (kind) {
    case "gregoryMonth":
      return 2 + back;
    case "fixedMonth":
    case "solarMonth":
    case "lunisolarMonth":
    case "lunisolarFortnight":
    case "buddhistFortnight":
    case "lunisolarPrintedDay":
      return 1 + back;
    default:
      return unhandledKind(kind);
  }
}

/** The most lines a printed list can have: the reference plus every row's calls. */
export const MAX_CALL_LINES =
  1 +
  CALENDRICAL_CALENDARS.reduce((sum, row) => sum + callsOfKind(row.kind), 0);

/**
 * The widest text each calendar can write in each locale for this tool's dates: the rows' sample
 * dates and the presets' dates (`sampleTexts`). The set does not depend on the date typed, so a text
 * slot never resizes while the reader types.
 */
export function textSamples(
  lib: CalendricalLib,
  locales: readonly string[],
): Record<"iso" | CalendricalId, string[]> {
  return sampleTexts(lib, locales, [
    ...SAMPLE_DATES,
    ...CALENDRICAL_PRESETS.map(presetDate),
  ]);
}
