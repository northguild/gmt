/**
 * The facts of an anniversary tool: one month and day of a calendar in eight of its years, and
 * what one to four years after the first of them lands on, under every variant. No DOM.
 *
 * A tool binds its calendar once: the variants, the presets and the library calls. Every date and
 * duration is a library call, and a `""` is kept as the library gave it. No variant is preferred.
 */
import type { Overflow as LibraryOverflow } from "@northguild/gmt";
import type { Call } from "./calendrical-text";
import type { DayLib } from "./day-lib";
import type { VariantCalendar } from "./printed-date-check";
import { ROW_COUNT, yearSpan } from "./year-rows";
import { yearNumber } from "./year-input";

type Overflow = NonNullable<LibraryOverflow>;

export interface AnniversaryArgs {
  year?: number | string;
  monthCode?: string;
  day?: number | string;
  later?: number | string;
  overflow?: string;
  preset?: string;
}

/** How many years on the second section asks about. */
export const LATER_CHOICES = [1, 2, 3, 4] as const;
type Later = (typeof LATER_CHOICES)[number];

export const OVERFLOW_CHOICES: readonly { value: Overflow; label: string }[] = [
  { value: "constrain", label: "Use the last day" },
  { value: "reject", label: "Give no date" },
];

/** The preset list's entry for values no preset holds. */
export const CUSTOM_PRESET_ID = "custom";

export interface AnniversaryState {
  year: string;
  monthCode: string;
  day: string;
  later: Later;
  overflow: Overflow;
}

export interface AnniversaryPreset extends AnniversaryState {
  id: string;
  label: string;
  description: string;
}

export interface YearsFacts {
  /** The eight years, the first being the reader's. */
  years: readonly number[];
  /** One list per variant, in their order; `""` where it has no such day that year. */
  isos: readonly (readonly string[])[];
  /** The weekday beside each of `isos`, `""` beside `""`. */
  weekdays: readonly (readonly string[])[];
  /** The first year's builds. */
  calls: readonly Call[];
}

export interface LaterRow<V extends string, D> {
  rule: V;
  /** The variant's own first-year ISO date. */
  start: string;
  /** What adding the years returned; `""` for none. */
  end: string;
  /** The duration from `start` to `end`; `""` where there is no `end`. */
  duration: string;
  /** The calendar date `end` reads under the variant; `null` where there is no `end`. */
  landing: D | null;
  /** The weekday of `end`; `""` where there is none. */
  weekday: string;
  /** The add and the diff that were made. */
  calls: readonly Call[];
}

interface Answer {
  result: string;
  call: Call;
}

interface AnniversaryCalendar<
  L extends DayLib,
  V extends string,
  D,
> extends VariantCalendar<L, V> {
  presets: readonly AnniversaryPreset[];
  /** The calendar date of an ISO date under a variant, `null` for none. */
  dateIn(lib: L, iso: string, variant: V): D | null;
  add(
    lib: L,
    iso: string,
    years: Later,
    variant: V,
    overflow: Overflow,
  ): Answer;
  diff(lib: L, from: string, to: string, variant: V): Answer;
}

const pick = ({
  year,
  monthCode,
  day,
  later,
  overflow,
}: AnniversaryState): AnniversaryState => ({
  year,
  monthCode,
  day,
  later,
  overflow,
});

const laterOf = (value: unknown, fallback: Later): Later =>
  LATER_CHOICES.find((n) => String(n) === String(value)) ?? fallback;

const overflowOf = (value: unknown, fallback: Overflow): Overflow =>
  OVERFLOW_CHOICES.find((o) => o.value === value)?.value ?? fallback;

const weekdayOf = (lib: DayLib, iso: string): string =>
  iso === "" ? "" : lib.calendar.formatDate(iso, "en", { weekday: "long" });

function laterRow<L extends DayLib, V extends string, D>(
  c: AnniversaryCalendar<L, V, D>,
  lib: L,
  state: AnniversaryState,
  rule: V,
  start: string,
): LaterRow<V, D> {
  const none = { rule, start, end: "", duration: "", landing: null };
  if (start === "") return { ...none, weekday: "", calls: [] };
  const added = c.add(lib, start, state.later, rule, state.overflow);
  const end = added.result;
  if (end === "") return { ...none, weekday: "", calls: [added.call] };
  const between = c.diff(lib, start, end, rule);
  return {
    rule,
    start,
    end,
    duration: between.result,
    landing: c.dateIn(lib, end, rule),
    weekday: weekdayOf(lib, end),
    calls: [added.call, between.call],
  };
}

export function anniversaryDates<L extends DayLib, V extends string, D>(
  c: AnniversaryCalendar<L, V, D>,
) {
  const presetOf = (id: string | undefined) =>
    c.presets.find((p) => p.id === id);

  /** The eight years; `null` for a year or a day that is no whole number. */
  function yearsFacts(lib: L, state: AnniversaryState): YearsFacts | null {
    const year = yearNumber(state.year);
    const day = yearNumber(state.day);
    if (Number.isNaN(year) || Number.isNaN(day)) return null;
    const built = yearSpan(year, ROW_COUNT, (y) => ({
      year: y,
      rows: c.build(lib, { year: y, monthCode: state.monthCode, day }),
    }));
    const isos = c.variants.map((_, i) =>
      built.map(({ rows }) => rows[i]!.iso),
    );
    return {
      years: built.map((b) => b.year),
      isos,
      weekdays: isos.map((list) => list.map((iso) => weekdayOf(lib, iso))),
      calls: built[0]!.rows.map((row) => row.call),
    };
  }

  return {
    isSeeded: (args: AnniversaryArgs): boolean =>
      args.preset !== undefined ||
      args.year !== undefined ||
      args.monthCode !== undefined ||
      args.day !== undefined ||
      args.later !== undefined ||
      args.overflow !== undefined,

    /** The values a preset sets; `undefined` for an id the list does not hold. */
    presetState(id: string): AnniversaryState | undefined {
      const preset = presetOf(id);
      return preset && pick(preset);
    },

    /** The preset whose values the state holds, or the custom entry. */
    matchPreset: (state: AnniversaryState): string =>
      c.presets.find(
        (p) =>
          p.year === state.year &&
          p.monthCode === state.monthCode &&
          p.day === state.day &&
          p.later === state.later &&
          p.overflow === state.overflow,
      )?.id ?? CUSTOM_PRESET_ID,

    /** The reader's values over a preset's; with no preset named, over the first one's. */
    readArgs(args: AnniversaryArgs): AnniversaryState {
      const base = pick(presetOf(args.preset) ?? c.presets[0]!);
      return {
        year: args.year === undefined ? base.year : String(args.year),
        monthCode: args.monthCode ?? base.monthCode,
        day: args.day === undefined ? base.day : String(args.day),
        later: laterOf(args.later, base.later),
        overflow: overflowOf(args.overflow, base.overflow),
      };
    },

    permalinkOf: (state: AnniversaryState): Record<string, string> => ({
      year: state.year,
      monthCode: state.monthCode,
      day: state.day,
      later: String(state.later),
      overflow: state.overflow,
    }),

    yearsFacts,

    /** One row per variant, each from its own first-year date; `null` years give no start. */
    laterFacts: (
      lib: L,
      state: AnniversaryState,
      years: YearsFacts | null = yearsFacts(lib, state),
    ): readonly LaterRow<V, D>[] =>
      c.variants.map((variant, i) =>
        laterRow(c, lib, state, variant, years?.isos[i]![0] ?? ""),
      ),
  };
}

/** The reader's `later` and `overflow` from a select's text, else what it held. */
export function laterChoices(
  later: unknown,
  overflow: unknown,
  held: AnniversaryState,
): Pick<AnniversaryState, "later" | "overflow"> {
  return {
    later: laterOf(later, held.later),
    overflow: overflowOf(overflow, held.overflow),
  };
}

/**
 * The status sentence every anniversary tool says: the first year's date, what it reads, and what
 * the asked number of years later lands on. A tool writes its own dates.
 */
export function anniversarySummary<R>(write: {
  day(date: { year: number; monthCode: string; day: number }): string;
  first(facts: YearsFacts): string;
  later(rows: R): string;
}): (
  state: AnniversaryState,
  facts: YearsFacts | null,
  rows: R | null,
) => string {
  return (state, facts, rows) => {
    if (facts === null || rows === null) {
      return "No signal. The year or the day is not a whole number.";
    }
    const day = write.day({
      year: facts.years[0]!,
      monthCode: state.monthCode,
      day: Number(state.day),
    });
    const years = state.later === 1 ? "1 year" : `${state.later} years`;
    return `${day}: ${write.first(facts)}. ${years} later: ${write.later(rows)}.`;
  };
}
