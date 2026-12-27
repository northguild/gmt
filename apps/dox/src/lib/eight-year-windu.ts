/**
 * The Eight-Year Windu's facts: what the reader asked for, and the eight years of the windu the
 * shown year stands in, under both counts. No DOM.
 *
 * Every date, weton and length is a library call (`javanese-reader.ts`): the shown year's first day
 * gives its place in the windu, the windu's first year follows, and each year and month is built
 * and read back. No length is worked out here, and neither count is preferred.
 */
import type {
  JavaneseCalendarDate,
  JavaneseKurup,
  JavaneseWeton,
} from "@northguild/gmt";
import {
  CUSTOM_PRESET_ID,
  WINDU_PRESETS,
} from "~/data/eight-year-windu-presets";
import { KURUP_RANGE, MONTHS, WINDU } from "~/data/javanese-names";
import { printCalls, type Call } from "./calendrical-text";
import type { JavaneseLib } from "./javanese-lib";
import { buildDay, KURUPS, readEach, readWeton } from "./javanese-reader";
import type { MonthRow } from "./lunar-reader";
import { yearNumber } from "./year-input";

/** How many years a windu holds: one per name. */
export const WINDU_LENGTH = WINDU.entries.length;

/** The slider's ends: the first Asapon year, to one windu past the last. */
export const YEAR_BOUNDS = {
  min: KURUP_RANGE.asapon.firstYear,
  max: KURUP_RANGE.asapon.lastYear + WINDU_LENGTH,
};

export interface EightYearWinduArgs {
  preset?: string;
  year?: string | number;
  kurup?: string;
}

export interface WinduState {
  /** The year as given; `null` is the reader's own year, which the library reads. */
  year: string | null;
  /** The count the months are read in. */
  kurup: JavaneseKurup;
}

const DEFAULT_KURUP: JavaneseKurup = "asapon";

export const isSeeded = (args: EightYearWinduArgs): boolean =>
  args.year !== undefined ||
  args.kurup !== undefined ||
  args.preset !== undefined;

const presetOf = (id: string | undefined) =>
  WINDU_PRESETS.find((p) => p.id === id);

/** A preset's state; `undefined` for an id the list does not hold. */
export function presetState(id: string): WinduState | undefined {
  const preset = presetOf(id);
  return (
    preset && {
      year: preset.year === null ? null : String(preset.year),
      kurup: preset.kurup,
    }
  );
}

/** A year is kept as given, so a refused one reopens as it was. */
export function readArgs(args: EightYearWinduArgs): WinduState {
  const preset = presetState(args.preset ?? "");
  return {
    year: args.year === undefined ? (preset?.year ?? null) : String(args.year),
    kurup:
      KURUPS.find((k) => k === args.kurup) ?? preset?.kurup ?? DEFAULT_KURUP,
  };
}

export const permalinkOf = ({
  year,
  kurup,
}: WinduState): Record<string, string> =>
  year === null ? { kurup } : { year, kurup };

/** The preset whose year and count the state holds, or the custom entry. */
export const matchPreset = (
  { year, kurup }: WinduState,
  readersYear: number | null,
): string =>
  WINDU_PRESETS.find(
    (p) => p.kurup === kurup && String(p.year ?? readersYear) === year,
  )?.id ?? CUSTOM_PRESET_ID;

/** One year in one count. */
interface CountYear {
  kurup: JavaneseKurup;
  /** The ISO date of 1 Sura, `""` where the count has no date. */
  iso: string;
  date: JavaneseCalendarDate | null;
  weton: JavaneseWeton | null;
  /** The calls behind the first day, and those behind its twelve months. */
  calls: readonly Call[];
  monthCalls: readonly Call[];
  /** The twelve months, `code` holding the month's name; none where the year has no date. */
  months: readonly MonthRow[];
}

export interface YearReading {
  year: number;
  /** In the order of `KURUPS`. */
  counts: readonly CountYear[];
}

function readMonths(
  lib: JavaneseLib,
  year: number,
): { months: MonthRow[]; calls: Call[] }[] {
  const out = KURUPS.map(() => ({
    months: [] as MonthRow[],
    calls: [] as Call[],
  }));
  for (const { code, name } of MONTHS.months) {
    const built = buildDay(lib, { year, monthCode: code, day: 1 });
    built.forEach(({ iso, call }, i) => {
      out[i]!.calls.push(call);
      if (iso === "") return;
      const read = readEach(lib, iso)[i]!;
      out[i]!.calls.push(read.call);
      out[i]!.months.push({
        year,
        code: name,
        first: iso,
        days: read.date?.daysInMonth ?? null,
        startsYear: out[i]!.months.length === 0,
      });
    });
  }
  return out;
}

/** One year of both counts: its first day, weton and months. */
export function readYear(lib: JavaneseLib, year: number): YearReading {
  const built = buildDay(lib, {
    year,
    monthCode: MONTHS.months[0]!.code,
    day: 1,
  });
  const months = readMonths(lib, year);
  const counts = built.map(({ kurup, iso, call }, i): CountYear => {
    const read = iso === "" ? undefined : readEach(lib, iso)[i];
    const weton = iso === "" ? undefined : readWeton(lib, iso);
    return {
      kurup,
      iso,
      date: read?.date ?? null,
      weton: weton?.weton ?? null,
      calls: [
        call,
        ...(read ? [read.call] : []),
        ...(weton ? [weton.call] : []),
      ],
      monthCalls: months[i]!.calls,
      months: months[i]!.months,
    };
  });
  return { year, counts };
}

export interface WinduFacts {
  /** The year as given. */
  text: string;
  /** `null` where the text is no whole number. */
  year: number | null;
  /** The shown year's place in its windu, counted from 1; `null` where neither count has a date. */
  place: number | null;
  /** The windu's years in order; none without a place. */
  years: readonly YearReading[];
  /** The shown year; for refused text, what the library answered for it. */
  shown: YearReading;
}

/** `read` is `readYear`, or the mount's copy that keeps what it has read. */
export function winduFacts(
  text: string,
  read: (year: number) => YearReading,
): WinduFacts {
  const year = yearNumber(text);
  const shown = read(year);
  if (!Number.isInteger(year)) {
    return { text, year: null, place: null, years: [], shown };
  }
  const place =
    shown.counts.find((count) => count.date !== null)?.date?.yearOfWindu ??
    null;
  const years =
    place === null
      ? []
      : WINDU.entries.map((_, i) => read(year - place + 1 + i));
  return { text, year, place, years, shown };
}

/** The calls behind the shown year: its first day in both counts, and the chosen count's months. */
export function callsOf({ shown }: WinduFacts, kurup: JavaneseKurup): string {
  const calls = [
    ...shown.counts.flatMap((count) => count.calls),
    ...shown.counts.find((c) => c.kurup === kurup)!.monthCalls,
  ];
  return printCalls([...new Map(calls.map((c) => [c.call, c])).values()]);
}
