/**
 * One Day, Two Kurup's facts: one ISO day's date under each count and its weton, and the window of
 * days round it with the date names both counts share. The mount and the page's WebMCP tool both
 * read these. No DOM; every date is a library call.
 */
import type { JavaneseCalendarDate, JavaneseWeton } from "@northguild/gmt";
import { KURUP_NAMES, KURUP_RANGE } from "~/data/javanese-names";
import { TWO_KURUP_PRESETS } from "~/data/one-day-two-kurup-presets";
import { printCalls } from "./calendrical-text";
import { datedPresets, type DatedArgs, type DatedState } from "./dated-presets";
import type { JavaneseLib } from "./javanese-lib";
import { buildDay, KURUPS, readEach, readWeton } from "./javanese-reader";

export type TwoKurupArgs = DatedArgs;
export type TwoKurupState = DatedState;

export const { isSeeded, presetDate, matchPreset, readArgs, permalinkOf } =
  datedPresets(TWO_KURUP_PRESETS);

/** The days drawn on each side of the chosen one. */
export const REACH = 3;

/** A day's date in each count, in the order of `KURUPS`; `null` where that count has none. */
export type KurupDates = readonly (JavaneseCalendarDate | null)[];

export type DayFacts =
  | {
      readonly kind: "ok";
      readonly iso: string;
      readonly weton: JavaneseWeton;
      readonly dates: KurupDates;
      /** Why a count has no date, one sentence for each such count. */
      readonly reasons: readonly string[];
      /** The calls made, one printed line each. */
      readonly calls: string;
    }
  | { readonly kind: "refused"; readonly calls: string };

const inWords = (lib: JavaneseLib, iso: string): string =>
  lib.calendar.formatDate(iso, "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const REASONS = {
  asapon: (lib: JavaneseLib) =>
    `${KURUP_NAMES.asapon} runs from ${inWords(lib, KURUP_RANGE.asapon.first)} to ${inWords(lib, KURUP_RANGE.asapon.last)}.`,
  aboge: (lib: JavaneseLib) =>
    `${KURUP_NAMES.aboge} begins on ${inWords(lib, KURUP_RANGE.aboge.first)}.`,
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
    reasons: rows.flatMap((row) =>
      row.date === null ? REASONS[row.kurup](lib) : [],
    ),
    calls,
  };
}

/** A date of the list both counts share, and the ISO date each count gives it, `""` for none. */
interface KurupName {
  readonly date: JavaneseCalendarDate;
  readonly built: readonly string[];
}

export interface TwoKurupWindow {
  /** The chosen day in the middle; a day past the end of the range has `""` for its date. */
  readonly days: readonly {
    readonly iso: string;
    readonly dates: KurupDates;
  }[];
  /**
   * Aboge's names of those days and of the day after. Aboge runs behind Asapon, so every Asapon
   * date of the days is among them. `null` where Aboge has no date.
   */
  readonly names: readonly (KurupName | null)[];
}

const ABOGE = KURUPS.indexOf("aboge");

export function windowOf(lib: JavaneseLib, centre: string): TwoKurupWindow {
  const read = Array.from({ length: REACH * 2 + 2 }, (_, i) => {
    const iso = lib.calendar.addDate(centre, { days: i - REACH });
    return { iso, dates: readEach(lib, iso).map((row) => row.date) };
  });
  return {
    days: read.slice(0, -1),
    names: read.map(({ dates }) => {
      const date = dates[ABOGE];
      return date
        ? { date, built: buildDay(lib, date).map((row) => row.iso) }
        : null;
    }),
  };
}

/** The place in `names` of a count's date, `-1` where the list lacks it. */
export const placeOf = (
  names: TwoKurupWindow["names"],
  date: JavaneseCalendarDate,
): number =>
  names.findIndex(
    (name) =>
      name !== null &&
      name.date.year === date.year &&
      name.date.monthCode === date.monthCode &&
      name.date.day === date.day,
  );

/** The civil month of a date, for the slider; `null` where the library refuses the date. */
export function civilMonthOf(
  lib: JavaneseLib,
  iso: string,
): { first: string; days: number; place: number } | null {
  const day = Number(lib.parseDayFromDate(iso));
  const days = lib.calendar.getDaysInMonth(iso);
  if (!day || !days) return null;
  return {
    first: lib.calendar.addDate(iso, { days: 1 - day }),
    days,
    place: day - 1,
  };
}
