/**
 * One Day, Two Kurup's facts: one ISO day's date under each count and its weton, and the civil
 * month round it with each day read in both. The mount reads both; the page's WebMCP tool reads
 * the day. No DOM; every date is a library call.
 */
import type { JavaneseCalendarDate, JavaneseWeton } from "@northguild/gmt";
import { KURUP_RANGE } from "~/data/calendar-ranges";
import { TWO_KURUP_PRESETS } from "~/data/one-day-two-kurup-presets";
import { printCalls } from "./calendrical-text";
import { datedPresets, type DatedArgs, type DatedState } from "./dated-presets";
import type { JavaneseLib } from "./javanese-lib";
import { isoMonth, type IsoMonth } from "./iso-month";
import { longDate, readEach, readWeton } from "./javanese-reader";

export type TwoKurupArgs = DatedArgs;
export type TwoKurupState = DatedState;

export const { isSeeded, presetDate, matchPreset, readArgs, permalinkOf } =
  datedPresets(TWO_KURUP_PRESETS);

/** A day's date in each count, in the order of `KURUPS`; `null` where that count has none. */
export type KurupDates = readonly (JavaneseCalendarDate | null)[];

export type DayFacts =
  | {
      readonly kind: "ok";
      readonly iso: string;
      readonly weton: JavaneseWeton;
      readonly dates: KurupDates;
      /** Why each count has no date, in the order of `KURUPS`; `""` where it has one. */
      readonly reasons: readonly string[];
      /** The calls made, one printed line each. */
      readonly calls: string;
    }
  | { readonly kind: "refused"; readonly calls: string };

const REASONS = {
  asapon: (lib: JavaneseLib) =>
    `Runs ${longDate(lib, KURUP_RANGE.asapon.first)} to ${longDate(lib, KURUP_RANGE.asapon.last)}.`,
  aboge: (lib: JavaneseLib) =>
    `Begins ${longDate(lib, KURUP_RANGE.aboge.first)}.`,
};

/** `refused` is text the library takes for no date, so it has no weton either. */
export function dayOf(lib: JavaneseLib, iso: string): DayFacts {
  const rows = readEach(lib, iso);
  const { weton, call } = readWeton(lib, iso);
  const calls = printCalls([
    ...rows.map((row) => row.call),
    { call: call.call, result: weton },
  ]);
  if (weton === null) return { kind: "refused", calls };
  return {
    kind: "ok",
    iso,
    weton,
    dates: rows.map((row) => row.date),
    reasons: rows.map((row) =>
      row.date === null ? REASONS[row.kurup](lib) : "",
    ),
    calls,
  };
}

export interface KurupMonth extends Pick<IsoMonth, "title" | "weeks"> {
  /** Each day of the month the library places, in order. */
  readonly days: ReadonlyMap<
    string,
    { readonly weton: JavaneseWeton; readonly dates: KurupDates }
  >;
}

/** The civil month of a date, each day in both counts; `null` where the library refuses the date. */
export function monthOf(lib: JavaneseLib, iso: string): KurupMonth | null {
  const month = isoMonth(lib.calendar, iso);
  if (month === null) return null;
  return {
    title: month.title,
    weeks: month.weeks,
    days: new Map(
      month.dates.map((day) => [
        day.iso,
        {
          weton: lib.javanese.convertDateToJavaneseWeton(day.iso)!,
          dates: readEach(lib, day.iso).map((row) => row.date),
        },
      ]),
    ),
  };
}

/** A Javanese month the civil month touches, from its first day there; `null` is no date. */
export interface MonthSpan {
  readonly from: string;
  readonly date: JavaneseCalendarDate | null;
}

/** The Javanese months one count runs through in a civil month, `count` its place in `KURUPS`. */
export function spansOf(month: KurupMonth, count: number): MonthSpan[] {
  const spans: MonthSpan[] = [];
  let last: string | undefined;
  for (const [from, { dates }] of month.days) {
    const date = dates[count] ?? null;
    const key = date === null ? "" : `${date.year} ${date.monthCode}`;
    if (key !== last) spans.push({ from, date });
    last = key;
  }
  return spans;
}
