/**
 * The Bangla Rule Split's facts: what the reader asked for, one day under all three rules, and
 * the stretches of one ISO year by how each rule's answer stands. No DOM.
 *
 * Every date is a library call (`bangla-reader.ts`), and a stretch starts where the answers
 * change: nothing works out a boundary. No rule is preferred.
 */
import type { BanglaCalendarDate, BanglaCalendarRule } from "@northguild/gmt";
import { monthLine } from "~/data/bangla-calendar";
import {
  CUSTOM_PRESET_ID,
  SPLIT_PRESETS,
} from "~/data/bangla-rule-split-presets";
import type { BanglaLib } from "./bangla-lib";
import { banglaDateText, readDay, RULES, ruleLine } from "./bangla-reader";
import { printCalls } from "./calendrical-text";
import { isoDayWindow, type IsoDayWindow } from "./iso-day-window";
import { keyedRuns, sampleRuns, type KeyedRun } from "./sample-runs";
import { isoDateOfYear } from "./year-input";

export interface BanglaRuleSplitArgs {
  date?: string;
  preset?: string;
}

export interface SplitState {
  /** The ISO date as given; `""` for a cleared field. */
  date: string;
}

export const isSeeded = (args: BanglaRuleSplitArgs): boolean =>
  args.date !== undefined || args.preset !== undefined;

/** The day a preset sets; `undefined` for an id the list does not hold. */
export const presetDate = (id: string | undefined): string | undefined =>
  SPLIT_PRESETS.find((p) => p.id === id)?.date;

/** The preset whose day the state holds, or the custom entry. */
export const matchPreset = (date: string): string =>
  SPLIT_PRESETS.find((p) => p.date === date)?.id ?? CUSTOM_PRESET_ID;

/** A date is kept as given, so a refused one reopens as it was; with none, the preset's or today. */
export const readArgs = (
  args: BanglaRuleSplitArgs,
  today: string,
): SplitState => ({
  date: args.date ?? presetDate(args.preset) ?? today,
});

export const permalinkOf = ({ date }: SplitState): Record<string, string> => ({
  date,
});

export interface SplitFacts {
  date: string;
  /** `null` when the library refuses the text. */
  reading: {
    rows: readonly { rule: BanglaCalendarRule; date: BanglaCalendarDate }[];
    /** How many different dates the three rules give. */
    answers: number;
  } | null;
  /** One per rule, in the order of `RULES`; none for a refused date. */
  plates: readonly { top: string; bottom: string }[];
  /** The sentence under the plates; `""` for a refused date. */
  line: string;
  /** The calls made, one printed line each. */
  calls: string;
}

export function splitFacts(lib: BanglaLib, date: string): SplitFacts {
  const day = readDay(lib, date);
  const calls = printCalls(day.calls);
  if (day.kind === "refused") {
    return { date, reading: null, plates: [], line: "", calls };
  }
  return {
    date,
    reading: { rows: day.rows, answers: day.answers },
    plates: day.rows.map((row) => ({
      top: banglaDateText(row.date),
      bottom: monthLine(row.date.monthCode, row.date.daysInMonth),
    })),
    line: ruleLine(day.standing, "Bangla date"),
    calls,
  };
}

const STANDING_TEXT: Record<string, string> = {
  alone: "alone",
  three: "three answers",
};

export interface YearStanding {
  year: number;
  /** Every ISO day of the year. */
  window: IsoDayWindow;
  /**
   * Each rule's runs of days by how its answer stands: `agree`, `alone`, `three`, or `""` where
   * the library gives no date.
   */
  runs: Record<BanglaCalendarRule, KeyedRun[]>;
}

/** One ISO year, each day read once. A year the library cannot write holds no day. */
export function yearStanding(lib: BanglaLib, year: number): YearStanding {
  const window = isoDayWindow(
    lib.days,
    isoDateOfYear(year, "01-01"),
    isoDateOfYear(year, "12-31"),
  );
  const readings = new Map(window.dates.map((iso) => [iso, readDay(lib, iso)]));
  const runsOf = (index: number): KeyedRun[] =>
    keyedRuns(
      window.dates,
      (iso) => {
        const day = readings.get(iso)!;
        return day.kind === "read" ? day.standing[index]! : "";
      },
      (_, key) => STANDING_TEXT[key] ?? "",
    );
  const runs = Object.fromEntries(
    RULES.map((rule, index) => [rule, runsOf(index)]),
  ) as Record<BanglaCalendarRule, KeyedRun[]>;
  return { year, window, runs };
}

interface Stretch {
  from: string;
  to: string;
  days: number;
}

/**
 * The stretches in which a rule's date differs from both others: its `alone` and `three` runs,
 * joined where they touch.
 */
export function aloneStretches(
  { window, runs }: YearStanding,
  rule: BanglaCalendarRule,
): Stretch[] {
  const ends = runs[rule].flatMap((run) => {
    const key = run.key === "alone" || run.key === "three" ? "alone" : "";
    return [
      { at: run.from, key, text: "" },
      { at: run.to, key, text: "" },
    ];
  });
  return sampleRuns(ends)
    .filter((run) => run.key === "alone")
    .map((run) => ({
      from: window.dates[run.from]!,
      to: window.dates[run.to]!,
      days: run.to - run.from + 1,
    }));
}
