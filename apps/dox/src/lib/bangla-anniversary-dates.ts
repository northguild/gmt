/**
 * Bangla Anniversary Dates' facts: one Bangla month and day in eight Bangla years, and what one to
 * four years after the first of them lands on, under all three rules. No DOM.
 *
 * Every date and duration is a library call, and a `""` is kept as the library gave it. No rule is
 * preferred.
 */
import type {
  BanglaCalendarDate,
  BanglaCalendarRule,
  Overflow as LibraryOverflow,
} from "@northguild/gmt";
import {
  ANNIVERSARY_PRESETS,
  CUSTOM_PRESET_ID,
} from "~/data/bangla-anniversary-dates-presets";
import type { BanglaLib } from "./bangla-lib";
import { buildDay, readDay, RULES } from "./bangla-reader";
import { literal } from "./literal";
import { ROW_COUNT, yearSpan } from "./year-rows";
import { yearNumber } from "./year-input";

type Overflow = NonNullable<LibraryOverflow>;

export interface BanglaAnniversaryDatesArgs {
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
  { value: "constrain", label: "Use the month's last day" },
  { value: "reject", label: "Give no date" },
];

export interface AnniversaryState {
  year: string;
  monthCode: string;
  day: string;
  later: Later;
  overflow: Overflow;
}

interface Call {
  readonly call: string;
  readonly result: unknown;
}

export interface YearsFacts {
  /** The eight Bangla years, the first being the reader's. */
  years: readonly number[];
  /** One list per rule in the order of `RULES`; `""` where the rule has no such day that year. */
  isos: readonly (readonly string[])[];
  /** The weekday beside each of `isos`, `""` beside `""`. */
  weekdays: readonly (readonly string[])[];
  /** The first year's three builds. */
  calls: readonly Call[];
}

export interface LaterRow {
  rule: BanglaCalendarRule;
  /** The rule's own first-year ISO date. */
  start: string;
  /** What adding the years returned; `""` for none. */
  end: string;
  /** The duration from `start` to `end`; `""` where there is no `end`. */
  duration: string;
  /** The Bangla date `end` reads under the rule; `null` where there is no `end`. */
  landing: BanglaCalendarDate | null;
  /** The weekday of `end`; `""` where there is none. */
  weekday: string;
  /** The add and the diff that were made. */
  calls: readonly Call[];
}

export const isSeeded = (args: BanglaAnniversaryDatesArgs): boolean =>
  args.preset !== undefined ||
  args.year !== undefined ||
  args.monthCode !== undefined ||
  args.day !== undefined ||
  args.later !== undefined ||
  args.overflow !== undefined;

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

const presetOf = (id: string | undefined) =>
  ANNIVERSARY_PRESETS.find((p) => p.id === id);

/** The values a preset sets; `undefined` for an id the list does not hold. */
export function presetState(id: string): AnniversaryState | undefined {
  const preset = presetOf(id);
  return preset && pick(preset);
}

/** The preset whose values the state holds, or the custom entry. */
export const matchPreset = (state: AnniversaryState): string =>
  ANNIVERSARY_PRESETS.find(
    (p) =>
      p.year === state.year &&
      p.monthCode === state.monthCode &&
      p.day === state.day &&
      p.later === state.later &&
      p.overflow === state.overflow,
  )?.id ?? CUSTOM_PRESET_ID;

export const laterOf = (value: unknown, fallback: Later): Later =>
  LATER_CHOICES.find((n) => String(n) === String(value)) ?? fallback;

export const overflowOf = (value: unknown, fallback: Overflow): Overflow =>
  OVERFLOW_CHOICES.find((o) => o.value === value)?.value ?? fallback;

/** The reader's values over a preset's; with no preset named, over the first one's. */
export function readArgs(args: BanglaAnniversaryDatesArgs): AnniversaryState {
  const base = pick(presetOf(args.preset) ?? ANNIVERSARY_PRESETS[0]!);
  return {
    year: args.year === undefined ? base.year : String(args.year),
    monthCode: args.monthCode ?? base.monthCode,
    day: args.day === undefined ? base.day : String(args.day),
    later: laterOf(args.later, base.later),
    overflow: overflowOf(args.overflow, base.overflow),
  };
}

export const permalinkOf = (
  state: AnniversaryState,
): Record<string, string> => ({
  year: state.year,
  monthCode: state.monthCode,
  day: state.day,
  later: String(state.later),
  overflow: state.overflow,
});

const weekdayOf = (lib: BanglaLib, iso: string): string =>
  iso === "" ? "" : lib.calendar.formatDate(iso, "en", { weekday: "long" });

/** The eight years; `null` for a year or a day that is no whole number. */
export function yearsFacts(
  lib: BanglaLib,
  state: AnniversaryState,
): YearsFacts | null {
  const year = yearNumber(state.year);
  const day = yearNumber(state.day);
  if (Number.isNaN(year) || Number.isNaN(day)) return null;
  const built = yearSpan(year, ROW_COUNT, (y) => ({
    year: y,
    rows: buildDay(lib, { year: y, monthCode: state.monthCode, day }),
  }));
  const isos = RULES.map((_, i) => built.map(({ rows }) => rows[i]!.iso));
  return {
    years: built.map((b) => b.year),
    isos,
    weekdays: isos.map((list) => list.map((iso) => weekdayOf(lib, iso))),
    calls: built[0]!.rows.map((row) => row.call),
  };
}

function laterRow(
  lib: BanglaLib,
  state: AnniversaryState,
  rule: BanglaCalendarRule,
  start: string,
): LaterRow {
  const none = { rule, start, end: "", duration: "", landing: null };
  if (start === "") return { ...none, weekday: "", calls: [] };
  const years = { years: state.later };
  const options = { overflow: state.overflow };
  const end = lib.bangla.addDateInBanglaCalendar(start, years, rule, options);
  const add = {
    call: `addDateInBanglaCalendar(${[start, years, rule, options].map(literal).join(", ")})`,
    result: end,
  };
  if (end === "") return { ...none, weekday: "", calls: [add] };
  const duration = lib.bangla.diffDateAsDurationInBanglaCalendar(
    start,
    end,
    "years",
    rule,
  );
  const read = readDay(lib, end);
  return {
    rule,
    start,
    end,
    duration,
    landing:
      read.kind === "read"
        ? (read.rows.find((row) => row.rule === rule)?.date ?? null)
        : null,
    weekday: weekdayOf(lib, end),
    calls: [
      add,
      {
        call: `diffDateAsDurationInBanglaCalendar(${[start, end, "years", rule].map(literal).join(", ")})`,
        result: duration,
      },
    ],
  };
}

/** One row per rule, each from that rule's own first-year date; `null` years give no start. */
export function laterFacts(
  lib: BanglaLib,
  state: AnniversaryState,
  years: YearsFacts | null = yearsFacts(lib, state),
): readonly LaterRow[] {
  return RULES.map((rule, i) =>
    laterRow(lib, state, rule, years?.isos[i]![0] ?? ""),
  );
}
