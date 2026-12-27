/**
 * What Ten Weeks Side by Side reads, with no DOM: its state, the two weeks of the Pawukon round a
 * date, the runs of one number in each of the ten weeks and the calls made. The library reads
 * every date and finds both ends; the cycle's length is written nowhere.
 */
import type { BalinesePawukonDate } from "@northguild/gmt";
import { TEN_WEEKS_PRESETS } from "~/data/ten-weeks-side-by-side-presets";
import { WEEKS } from "~/data/pawukon-names";
import { printedCall } from "./call-probes";
import { printDateCalls } from "./calendrical-text";
import { datedPresets, type DatedArgs, type DatedState } from "./dated-presets";
import { isoDayWindow } from "./iso-day-window";
import type { PawukonLib } from "./pawukon-lib";
import { findOnOrAfter, findOnOrBefore } from "./pawukon-reader";

export type TenWeeksArgs = DatedArgs;
export type TenWeeksState = DatedState;

export const { isSeeded, presetDate, matchPreset, readArgs, permalinkOf } =
  datedPresets(TEN_WEEKS_PRESETS);

/** The days of the window: the week of the cycle before the date's, and its own. */
export const WINDOW_DAYS = 14;

export interface WindowDay {
  readonly date: string;
  readonly day: BalinesePawukonDate;
}

interface Call {
  readonly call: string;
  readonly result: unknown;
}

export interface TwoWeeks {
  /** The days that have a date, in order. */
  readonly days: readonly WindowDay[];
  /** The calls that set the window: the two finds and the step back. */
  readonly calls: readonly Call[];
}

export interface DayFacts {
  readonly date: string;
  /** `null` where the library refused the text. */
  readonly day: BalinesePawukonDate | null;
  readonly call: Call;
}

export interface TenWeeksReader {
  read(date: string): DayFacts;
  /** The two weeks round a date the library read. */
  windowOf(date: string, day: BalinesePawukonDate): TwoWeeks;
}

/** Each day is read once and kept. */
export function tenWeeksReader(lib: PawukonLib): TenWeeksReader {
  const known = new Map<string, BalinesePawukonDate | null>();
  const dayOf = (date: string): BalinesePawukonDate | null => {
    let day = known.get(date);
    if (day === undefined) {
      day = lib.pawukon.convertDateToBalinesePawukon(date);
      known.set(date, day);
    }
    return day;
  };

  return {
    read(date) {
      const day = dayOf(date);
      return {
        date,
        day,
        /* The day itself, so it prints once as an object and not again as text. */
        call: {
          call: printedCall("convertDateToBalinesePawukon", [date], day).call,
          result: day,
        },
      };
    },
    windowOf(date, { wuku }) {
      const sunday = findOnOrBefore(lib, { wuku, dayOfWeek: 7 }, date);
      const saturday = findOnOrAfter(lib, { wuku, dayOfWeek: 6 }, date);
      const calls: Call[] = [
        { call: sunday.call, result: sunday.date },
        { call: saturday.call, result: saturday.date },
      ];
      let earlier = "";
      if (sunday.date !== "") {
        const args = [sunday.date, { weeks: -1 }] as const;
        earlier = lib.calendar.addDate(...args);
        calls.push(printedCall("addDate", args, earlier));
      }
      /* At an end of the range, the window stops at the first day that has an answer. */
      const start = earlier || sunday.date || date;
      const end = saturday.date || date;
      const days = isoDayWindow(lib.days, start, end).dates.flatMap((iso) => {
        const day = dayOf(iso);
        return day === null ? [] : { date: iso, day };
      });
      return { days, calls };
    },
  };
}

type Week = (typeof WEEKS)[number]["field"];

export interface Run {
  /** The first day's place in the window. */
  readonly from: number;
  readonly span: number;
  /** `null` for a day with no day in this week, which stays on its own. */
  readonly value: number | null;
}

/** One week's runs of one number over the window's days. */
export function runsOf(days: readonly WindowDay[], week: Week): Run[] {
  const runs: Run[] = [];
  days.forEach(({ day }, i) => {
    const value = day[week] ?? null;
    const last = runs.at(-1);
    if (last !== undefined && value !== null && last.value === value) {
      runs[runs.length - 1] = { ...last, span: last.span + 1 };
    } else {
      runs.push({ from: i, span: 1, value });
    }
  });
  return runs;
}

/**
 * `3 days in a row, 2026-06-14 to 2026-06-16` for the run that holds the day at `at`, else `""`.
 * A run that touches an end of the window may be longer than what is drawn, so it gets no line.
 */
export function heldLineOf(
  days: readonly WindowDay[],
  week: Week,
  at: number,
): string {
  const run = runsOf(days, week).find(
    (r) => at >= r.from && at < r.from + r.span,
  );
  if (run === undefined || run.span < 2) return "";
  if (run.from === 0 || run.from + run.span === days.length) return "";
  return `${run.span} days in a row, ${days[run.from]!.date} to ${days[run.from + run.span - 1]!.date}`;
}

/** The most lines the calls take: the read, the two finds and the step back. */
export const MAX_CALL_LINES = 4;

/** The calls as source, a find with no date reading so; `window` is `null` for a refused date. */
export function callText(facts: DayFacts, window: TwoWeeks | null): string {
  return printDateCalls([facts.call, ...(window?.calls ?? [])]);
}
