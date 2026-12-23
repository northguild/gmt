/**
 * The Printed Bangla Date Check's facts: a Bangla date as printed, the ISO date beside it, which
 * rules give the pair, and the days the strip draws. No DOM.
 *
 * Every date is a library call. A rule gives the pair when the ISO date it builds is the same text
 * as the typed one; no rule is preferred, and nothing says a paper is wrong.
 */
import type { BanglaCalendarDate, BanglaCalendarRule } from "@northguild/gmt";
import { RULE_LABELS } from "~/data/bangla-calendar";
import {
  CUSTOM_PRESET_ID,
  PRINTED_PRESETS,
} from "~/data/printed-bangla-date-check-presets";
import type { BanglaLib } from "./bangla-lib";
import { buildDay, readDay, RULES } from "./bangla-reader";
import { printCalls } from "./calendrical-text";
import { isoDayWindow, type IsoDayWindow } from "./iso-day-window";
import { keyedRuns, type KeyedRun } from "./sample-runs";
import { yearNumber } from "./year-input";

export interface PrintedBanglaDateCheckArgs {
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

type PairAnswer =
  /** The rules that give the pair; `[]` for none. */
  | { kind: "pair"; rules: readonly BanglaCalendarRule[] }
  /** No ISO date typed: how many distinct ones the rules give, and which rules have the day. */
  | { kind: "no-date"; isoDates: number; rules: readonly BanglaCalendarRule[] }
  /** No rule has the Bangla day. */
  | { kind: "no-day" }
  /** The year or the day is no whole number. */
  | { kind: "refused-text" }
  | { kind: "refused-date" };

/** The typed ISO date under one rule; `null` when there is none to read. */
type Reading = BanglaCalendarDate | null;

interface PrintedStrip {
  window: IsoDayWindow;
  lanes: Record<
    BanglaCalendarRule,
    { runs: readonly KeyedRun[]; at: number | null }
  >;
  paper: { at: number | null; note: "" | "no ISO date" | "outside these days" };
}

export interface PrintedFacts {
  state: PrintedState;
  answer: PairAnswer;
  /** The ISO date each rule builds, in the order of `RULES`; `""` where it has no such day. */
  isos: readonly string[];
  /** The weekday of each of `isos`, `""` beside `""`. */
  weekdays: readonly string[];
  /** One per rule; all `null` with no ISO date or a refused one. */
  readings: readonly Reading[];
  /** The library refused the typed ISO date. */
  refusedDate: boolean;
  /** `null` until some day has been built. */
  strip: PrintedStrip | null;
  calls: string;
}

export const isSeeded = (args: PrintedBanglaDateCheckArgs): boolean =>
  args.preset !== undefined ||
  args.year !== undefined ||
  args.monthCode !== undefined ||
  args.day !== undefined ||
  args.date !== undefined;

const presetOf = (id: string | undefined) =>
  PRINTED_PRESETS.find((p) => p.id === id);

/** The values a preset sets; `undefined` for an id the list does not hold. */
export function presetState(id: string): PrintedState | undefined {
  const preset = presetOf(id);
  return preset && pick(preset);
}

const pick = ({ year, monthCode, day, date }: PrintedState): PrintedState => ({
  year,
  monthCode,
  day,
  date,
});

/** The preset whose pair the state holds, or the custom entry. */
export const matchPreset = (state: PrintedState): string =>
  PRINTED_PRESETS.find(
    (p) =>
      p.year === state.year &&
      p.monthCode === state.monthCode &&
      p.day === state.day &&
      p.date === state.date,
  )?.id ?? CUSTOM_PRESET_ID;

/**
 * The reader's values over a preset's. With no preset, a reader who gave values gave no ISO date
 * unless they wrote one; with nothing given, the first preset.
 */
export function readArgs(args: PrintedBanglaDateCheckArgs): PrintedState {
  const named = presetOf(args.preset);
  const base = pick(named ?? PRINTED_PRESETS[0]!);
  if (named === undefined && isSeeded(args)) base.date = "";
  return {
    year: args.year === undefined ? base.year : String(args.year),
    monthCode: args.monthCode ?? base.monthCode,
    day: args.day === undefined ? base.day : String(args.day),
    date: args.date ?? base.date,
  };
}

export const permalinkOf = (state: PrintedState): Record<string, string> => ({
  ...pick(state),
});

/** The days the strip holds: seven before the earliest ISO date, sixteen in all. */
function stripWindow(
  lib: BanglaLib,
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

function stripOf(
  lib: BanglaLib,
  window: IsoDayWindow,
  isos: readonly string[],
  state: PrintedState,
  refusedDate: boolean,
): PrintedStrip {
  const at = (iso: string): number | null => {
    const i = window.dates.indexOf(iso);
    return i < 0 ? null : i;
  };
  const lanes = Object.fromEntries(
    RULES.map((rule, index) => [
      rule,
      {
        runs: keyedRuns(
          window.dates,
          (iso) =>
            lib.bangla.convertDateToBanglaCalendar(iso, rule)?.monthCode ?? "",
          (_, code) => code,
        ),
        at: at(isos[index]!),
      },
    ]),
  ) as unknown as PrintedStrip["lanes"];
  const paperAt = refusedDate ? null : at(state.date);
  const note =
    paperAt !== null
      ? ""
      : state.date === "" || refusedDate
        ? "no ISO date"
        : "outside these days";
  return { window, lanes, paper: { at: paperAt, note } };
}

function answerOf(
  state: PrintedState,
  numbers: readonly number[],
  isos: readonly string[],
  refusedDate: boolean,
): PairAnswer {
  if (numbers.some(Number.isNaN)) return { kind: "refused-text" };
  const having = RULES.filter((_, i) => isos[i] !== "");
  if (having.length === 0) return { kind: "no-day" };
  if (state.date === "") {
    const isoDates = new Set(isos.filter((iso) => iso !== "")).size;
    return { kind: "no-date", isoDates, rules: having };
  }
  if (refusedDate) return { kind: "refused-date" };
  return {
    kind: "pair",
    rules: RULES.filter((_, i) => isos[i] === state.date),
  };
}

/** `last` is the strip's window to keep when no rule has the day, so nothing moves. */
export function printedFacts(
  lib: BanglaLib,
  state: PrintedState,
  last: IsoDayWindow | null = null,
): PrintedFacts {
  const year = yearNumber(state.year);
  const day = yearNumber(state.day);
  const built = buildDay(lib, { year, monthCode: state.monthCode, day });
  const isos = built.map((row) => row.iso);
  const read = state.date === "" ? null : readDay(lib, state.date);
  const refusedDate = read?.kind === "refused";
  const window =
    stripWindow(
      lib,
      isos.filter((iso) => iso !== ""),
    ) ?? last;
  return {
    state,
    answer: answerOf(state, [year, day], isos, refusedDate),
    isos,
    weekdays: isos.map((iso) =>
      iso === "" ? "" : lib.calendar.formatDate(iso, "en", { weekday: "long" }),
    ),
    readings:
      read?.kind === "read"
        ? read.rows.map((row) => row.date)
        : RULES.map(() => null),
    refusedDate,
    strip:
      window === null ? null : stripOf(lib, window, isos, state, refusedDate),
    calls: printCalls([
      ...built.map((row) => row.call),
      ...(read?.calls ?? []),
    ]),
  };
}

const INVALID_TEXT = "⟨ NO SIGNAL — invalid input ⟩";
const NO_RULE_GIVES =
  "No rule gives this pair. The paper may follow another calendar, such as West Bengal's.";
const COUNT_WORDS = ["one ISO date", "two ISO dates", "three ISO dates"];

const allLine = "All three rules give this pair.";
const someLine = (rules: readonly BanglaCalendarRule[]): string =>
  `The ${rules.join(" and ")} rules give this pair.`;
const onlyPairLine = (rule: BanglaCalendarRule): string =>
  `Only the ${RULE_LABELS[rule]} gives this pair.`;
const onlyDayLine = (rule: BanglaCalendarRule): string =>
  `Only the ${RULE_LABELS[rule]} has this day.`;
const countLine = (isoDates: number): string =>
  `The rules give ${COUNT_WORDS[isoDates - 1]}.`;
const noDayLine = (year: string): string =>
  `No rule has this day in ${year.trim()}.`;

/** The sentence under the plates; `""` for a refused ISO date, whose field says so. */
export function lineOf({ answer, state }: PrintedFacts): string {
  switch (answer.kind) {
    case "refused-text":
      return INVALID_TEXT;
    case "refused-date":
      return "";
    case "no-day":
      return noDayLine(state.year);
    case "no-date":
      return answer.rules.length === 1
        ? onlyDayLine(answer.rules[0]!)
        : countLine(answer.isoDates);
    case "pair": {
      const { rules } = answer;
      if (rules.length === RULES.length) return allLine;
      if (rules.length === 0) return NO_RULE_GIVES;
      return rules.length === 1 ? onlyPairLine(rules[0]!) : someLine(rules);
    }
  }
}

/** Every sentence `lineOf` can say, with the longest year the year field takes. */
export const LINE_SAMPLES: readonly string[] = [
  INVALID_TEXT,
  NO_RULE_GIVES,
  allLine,
  someLine(RULES.slice(1)),
  ...RULES.flatMap((rule) => [onlyPairLine(rule), onlyDayLine(rule)]),
  ...COUNT_WORDS.map((_, i) => countLine(i + 1)),
  noDayLine("-272414"),
];
