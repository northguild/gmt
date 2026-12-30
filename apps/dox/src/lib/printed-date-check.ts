/**
 * The facts of a printed date check: a calendar date as a paper prints it, the ISO date beside it,
 * which variants of the calendar give the pair, and the days the strip draws. No DOM.
 *
 * A tool binds its calendar once: the variants, the presets and the two library calls. A variant
 * gives the pair when the ISO date it builds is the same text as the typed one; no variant is
 * preferred, and nothing says a paper is wrong.
 */
import { printCalls, type Call, signalText } from "./calendrical-text";
import type { DayLib } from "./day-lib";
import { isoDayWindow, type IsoDayWindow } from "./iso-day-window";
import { keyedRuns, type KeyedRun } from "./sample-runs";
import { yearNumber } from "./year-input";

export interface PrintedArgs {
  year?: number | string;
  monthCode?: string;
  day?: number | string;
  date?: string;
  preset?: string;
}

export interface PrintedState {
  year: string;
  monthCode: string;
  day: string;
  /** The ISO date as typed; `""` for none. */
  date: string;
}

export interface PrintedPreset extends PrintedState {
  id: string;
  label: string;
  description: string;
}

/** What a tool that asks every variant of one calendar says about that calendar. */
export interface VariantCalendar<L extends DayLib, V extends string> {
  /** In the order the tool shows them. */
  variants: readonly V[];
  /** One per variant: the ISO date of the calendar date, `""` where it has no such day. */
  build(
    lib: L,
    date: { year: number; monthCode: string; day: number },
  ): readonly { readonly iso: string; readonly call: Call }[];
}

interface PrintedCalendar<
  L extends DayLib,
  V extends string,
  D,
> extends VariantCalendar<L, V> {
  /** The preset entry for values that are no preset's. */
  customId: string;
  presets: readonly PrintedPreset[];
  /** The ISO date under each variant, or the library's refusal of the text. */
  read(
    lib: L,
    iso: string,
  ):
    | {
        kind: "read";
        dates: readonly (D | null)[];
        calls: readonly Call[];
      }
    | { kind: "refused"; calls: readonly Call[] };
  /** The month code of a date, `""` for none. */
  monthCodeOf(date: D | null): string;
}

type PairAnswer<V> =
  /** The variants that give the pair; `[]` for none. */
  | { kind: "pair"; rules: readonly V[] }
  /** No ISO date typed: how many distinct ones the variants give, and which have the day. */
  | { kind: "no-date"; isoDates: number; rules: readonly V[] }
  /** No variant has the calendar day. */
  | { kind: "no-day" }
  /** The year or the day is no whole number. */
  | { kind: "refused-text" }
  | { kind: "refused-date" };

interface PrintedStrip<V extends string> {
  window: IsoDayWindow;
  lanes: Record<V, { runs: readonly KeyedRun[]; at: number | null }>;
  paper: { at: number | null; note: "" | "no ISO date" | "outside these days" };
}

export interface PrintedFacts<V extends string, D> {
  state: PrintedState;
  answer: PairAnswer<V>;
  /** The ISO date each variant builds, in the order of the variants; `""` for no such day. */
  isos: readonly string[];
  /** The weekday of each of `isos`, `""` beside `""`. */
  weekdays: readonly string[];
  /** The typed ISO date under each variant; all `null` with no ISO date or a refused one. */
  readings: readonly (D | null)[];
  /** The library refused the typed ISO date. */
  refusedDate: boolean;
  /** `null` until some day has been built. */
  strip: PrintedStrip<V> | null;
  calls: string;
}

const pick = ({ year, monthCode, day, date }: PrintedState): PrintedState => ({
  year,
  monthCode,
  day,
  date,
});

/** The days the strip holds: seven before the earliest ISO date, sixteen in all. */
function stripWindow(
  lib: DayLib,
  found: readonly string[],
): IsoDayWindow | null {
  if (found.length === 0) return null;
  const earliest = found.reduce((a, b) => (lib.isBeforeDate(b, a) ? b : a));
  const first = lib.calendar.addDate(earliest, { days: -7 });
  return isoDayWindow(
    lib.days,
    first,
    lib.calendar.addDate(first, { days: 15 }),
  );
}

function stripOf<L extends DayLib, V extends string, D>(
  c: PrintedCalendar<L, V, D>,
  lib: L,
  window: IsoDayWindow,
  isos: readonly string[],
  state: PrintedState,
  refusedDate: boolean,
): PrintedStrip<V> {
  const at = (iso: string): number | null => {
    const i = window.dates.indexOf(iso);
    return i < 0 ? null : i;
  };
  const codes = new Map(
    window.dates.map((iso) => {
      const read = c.read(lib, iso);
      return [
        iso,
        c.variants.map((_, i) =>
          c.monthCodeOf(read.kind === "read" ? read.dates[i]! : null),
        ),
      ];
    }),
  );
  const lanes = Object.fromEntries(
    c.variants.map((variant, index) => [
      variant,
      {
        runs: keyedRuns(
          window.dates,
          (iso) => codes.get(iso)![index]!,
          (_, code) => code,
        ),
        at: at(isos[index]!),
      },
    ]),
  ) as unknown as PrintedStrip<V>["lanes"];
  const paperAt = refusedDate ? null : at(state.date);
  const note =
    paperAt !== null
      ? ""
      : state.date === "" || refusedDate
        ? "no ISO date"
        : "outside these days";
  return { window, lanes, paper: { at: paperAt, note } };
}

function answerOf<V>(
  variants: readonly V[],
  state: PrintedState,
  numbers: readonly number[],
  isos: readonly string[],
  refusedDate: boolean,
): PairAnswer<V> {
  if (numbers.some(Number.isNaN)) return { kind: "refused-text" };
  const having = variants.filter((_, i) => isos[i] !== "");
  if (having.length === 0) return { kind: "no-day" };
  if (state.date === "") {
    const isoDates = new Set(isos.filter((iso) => iso !== "")).size;
    return { kind: "no-date", isoDates, rules: having };
  }
  if (refusedDate) return { kind: "refused-date" };
  return {
    kind: "pair",
    rules: variants.filter((_, i) => isos[i] === state.date),
  };
}

const INVALID_LINE = signalText("invalid input");

/**
 * The sentences under a check's plates, from what its calendar says for a missing day, a missing
 * ISO date and a pair. A refused ISO date gets `""`: its field says so.
 */
export function printedLines<V extends string>(says: {
  noDay(year: string): string;
  noDate(answer: { isoDates: number; rules: readonly V[] }): string;
  pair(rules: readonly V[]): string;
}) {
  return {
    invalid: INVALID_LINE,
    lineOf({
      answer,
      state,
    }: {
      answer: PairAnswer<V>;
      state: PrintedState;
    }): string {
      switch (answer.kind) {
        case "refused-text":
          return INVALID_LINE;
        case "refused-date":
          return "";
        case "no-day":
          return says.noDay(state.year);
        case "no-date":
          return says.noDate(answer);
        case "pair":
          return says.pair(answer.rules);
      }
    },
  };
}

export function printedDateCheck<L extends DayLib, V extends string, D>(
  c: PrintedCalendar<L, V, D>,
) {
  const isSeeded = (args: PrintedArgs): boolean =>
    args.preset !== undefined ||
    args.year !== undefined ||
    args.monthCode !== undefined ||
    args.day !== undefined ||
    args.date !== undefined;

  const presetOf = (id: string | undefined) =>
    c.presets.find((p) => p.id === id);

  return {
    isSeeded,

    /** The values a preset sets; `undefined` for an id the list does not hold. */
    presetState(id: string): PrintedState | undefined {
      const preset = presetOf(id);
      return preset && pick(preset);
    },

    /** The preset whose pair the state holds, or the custom entry. */
    matchPreset: (state: PrintedState): string =>
      c.presets.find(
        (p) =>
          p.year === state.year &&
          p.monthCode === state.monthCode &&
          p.day === state.day &&
          p.date === state.date,
      )?.id ?? c.customId,

    /**
     * The reader's values over a preset's. With no preset, a reader who gave values gave no ISO
     * date unless they wrote one; with nothing given, the first preset.
     */
    readArgs(args: PrintedArgs): PrintedState {
      const named = presetOf(args.preset);
      const base = pick(named ?? c.presets[0]!);
      if (named === undefined && isSeeded(args)) base.date = "";
      return {
        year: args.year === undefined ? base.year : String(args.year),
        monthCode: args.monthCode ?? base.monthCode,
        day: args.day === undefined ? base.day : String(args.day),
        date: args.date ?? base.date,
      };
    },

    permalinkOf: (state: PrintedState): Record<string, string> => ({
      ...pick(state),
    }),

    /** `last` is the strip's window to keep when no variant has the day, so nothing moves. */
    facts(
      lib: L,
      state: PrintedState,
      last: IsoDayWindow | null = null,
    ): PrintedFacts<V, D> {
      const year = yearNumber(state.year);
      const day = yearNumber(state.day);
      const built = c.build(lib, { year, monthCode: state.monthCode, day });
      const isos = built.map((row) => row.iso);
      const read = state.date === "" ? null : c.read(lib, state.date);
      const refusedDate = read?.kind === "refused";
      const window =
        stripWindow(
          lib,
          isos.filter((iso) => iso !== ""),
        ) ?? last;
      return {
        state,
        answer: answerOf(c.variants, state, [year, day], isos, refusedDate),
        isos,
        weekdays: isos.map((iso) =>
          iso === ""
            ? ""
            : lib.calendar.formatDate(iso, "en", { weekday: "long" }),
        ),
        readings:
          read?.kind === "read" ? read.dates : c.variants.map(() => null),
        refusedDate,
        strip:
          window === null
            ? null
            : stripOf(c, lib, window, isos, state, refusedDate),
        calls: printCalls([
          ...built.map((row) => row.call),
          ...(read?.calls ?? []),
        ]),
      };
    },
  };
}
