/**
 * What Galungan Across the Years reads, with no DOM and no clock: its state, every date on which a
 * day of the Pawukon falls in each of eight ISO years, the days since the date before and the
 * calls made. The library finds every date and counts every day; the cycle's length is written
 * nowhere.
 */
import type { IsoWeekday } from "@northguild/gmt";
import { HOLY_DAY_PRESETS } from "~/data/galungan-across-the-years-presets";
import { WEEKDAYS, WUKU } from "~/data/pawukon-names";
import { printDateCalls } from "./calendrical-text";
import { printedCall } from "./call-probes";
import { CUSTOM_PRESET_ID } from "./dated-presets";
import type { PawukonLib } from "./pawukon-lib";
import { findOnOrAfter, findOnOrBefore } from "./pawukon-reader";
import { isoDateOfYear, yearNumber } from "./year-input";
import { ROW_COUNT, yearSpan } from "./year-rows";

export interface PawukonDayArgs {
  wuku?: number;
  dayOfWeek?: number;
  firstYear?: number | string;
  preset?: string;
}

export interface HolyDayState {
  wuku: number;
  dayOfWeek: IsoWeekday;
  /** The first year as typed. */
  firstYear: string;
}

const presetOf = (id: string | undefined) =>
  HOLY_DAY_PRESETS.find((p) => p.id === id);

/** A number the select offers, else the fallback. */
const offered = <C extends number>(
  value: number | undefined,
  entries: readonly { code: C }[],
  fallback: C,
): C => entries.find((e) => e.code === value)?.code ?? fallback;

/** The given values, else the preset's, else the first preset's from the reader's year. */
export function readArgs(args: PawukonDayArgs, thisYear: string): HolyDayState {
  const preset = presetOf(args.preset) ?? HOLY_DAY_PRESETS[0]!;
  return {
    wuku: offered(args.wuku, WUKU.entries, preset.wuku),
    dayOfWeek: offered(args.dayOfWeek, WEEKDAYS.entries, preset.dayOfWeek),
    firstYear: String(args.firstYear ?? preset.firstYear ?? thisYear),
  };
}

export const isSeeded = (args: PawukonDayArgs): boolean =>
  args.wuku !== undefined ||
  args.dayOfWeek !== undefined ||
  args.firstYear !== undefined ||
  args.preset !== undefined;

export const permalinkOf = ({ wuku, dayOfWeek, firstYear }: HolyDayState) => ({
  wuku,
  dayOfWeek,
  firstYear,
});

export const presetState = (
  id: string,
  thisYear: string,
): HolyDayState | undefined =>
  presetOf(id) === undefined ? undefined : readArgs({ preset: id }, thisYear);

/** The preset whose day and first year the state holds, or the custom entry. */
export function matchPreset(state: HolyDayState, thisYear: string): string {
  return (
    HOLY_DAY_PRESETS.find(
      (p) =>
        p.wuku === state.wuku &&
        p.dayOfWeek === state.dayOfWeek &&
        (p.firstYear ?? thisYear) === state.firstYear,
    )?.id ?? CUSTOM_PRESET_ID
  );
}

interface Call {
  readonly call: string;
  readonly result: unknown;
}

interface HolyDate {
  readonly date: string;
  /** Days since the date of this cycle day before it; `null` where there is none. */
  readonly since: number | null;
}

/**
 * `"none"` is a year the library reads and finds no date in, `"outside"` one whose 1 January is
 * past its range, `"refused"` a first year that is no integer.
 */
type YearStatus = "dates" | "none" | "outside" | "refused";

export interface HolyYear {
  readonly year: number;
  readonly status: YearStatus;
  readonly dates: readonly HolyDate[];
  readonly calls: readonly Call[];
}

export interface HolyDayFacts {
  /** `null` for a first year that is no integer. */
  readonly firstYear: number | null;
  readonly years: readonly HolyYear[];
  /** The first date on or after the reader's today; `""` where there is none. */
  readonly next: string;
  readonly nextCall: Call;
}

/** One year and the last date found, which the next year counts from. */
function readYear(
  lib: PawukonLib,
  position: HolyDayState,
  year: number,
  before: string,
): { read: HolyYear; last: string } {
  const jan1 = isoDateOfYear(year, "01-01");
  const calls: Call[] = [];
  const unread = (status: YearStatus) => ({
    read: { year, status, dates: [], calls },
    last: "",
  });
  const call = (name: string, args: readonly unknown[], result: unknown) =>
    calls.push({ call: printedCall(name, args, result).call, result });

  const valid = lib.calendar.isValidDate(jan1);
  call("isValidDate", [jan1], valid);
  if (!valid) return unread(Number.isNaN(year) ? "refused" : "outside");

  let last = before;
  if (last === "") {
    const eve = lib.calendar.addDate(jan1, { days: -1 });
    call("addDate", [jan1, { days: -1 }], eve);
    const found = findOnOrBefore(lib, position, eve);
    calls.push({ call: found.call, result: found.date });
    last = found.date;
  }

  const dec31 = isoDateOfYear(year, "12-31");
  const dates: HolyDate[] = [];
  let from = jan1;
  while (from !== "") {
    const found = findOnOrAfter(lib, position, from);
    calls.push({ call: found.call, result: found.date });
    const { date } = found;
    if (date === "" || lib.isAfterDate(date, dec31)) break;
    let since: number | null = null;
    if (last !== "") {
      const days = lib.calendar.diffDate(last, date, "days");
      call("diffDate", [last, date, "days"], days);
      since = typeof days === "number" ? days : null;
    }
    dates.push({ date, since });
    last = date;
    /* A strictly later match starts the day after this one. */
    from = lib.calendar.addDate(date, { days: 1 });
    call("addDate", [date, { days: 1 }], from);
  }
  return {
    read: { year, status: dates.length > 0 ? "dates" : "none", dates, calls },
    last: dates.at(-1)?.date ?? "",
  };
}

export function holyDayYears(
  lib: PawukonLib,
  state: HolyDayState,
  today: string,
): HolyDayFacts {
  const start = yearNumber(state.firstYear);
  let before = "";
  const years = yearSpan(start, ROW_COUNT, (year) => {
    const { read, last } = readYear(lib, state, year, before);
    before = last;
    return read;
  });
  const found = findOnOrAfter(lib, state, today);

  return {
    firstYear: Number.isNaN(start) ? null : start,
    years,
    next: found.date,
    nextCall: { call: found.call, result: found.date },
  };
}

/** The years with two dates, of the years the library read. */
export function twoDateYears(facts: HolyDayFacts): string {
  const read = facts.years.filter(
    (y) => y.status === "dates" || y.status === "none",
  );
  return `${read.filter((y) => y.dates.length === 2).length} of ${read.length}`;
}

/**
 * The most lines the calls of one year take: the check of 1 January, the date before it (two
 * calls), then for two dates three finds, two counts and two steps, and the next date.
 */
export const MAX_CALL_LINES = 11;

/** The open year's calls as source, then the next date's; a find with no date reads so. */
export function callText(facts: HolyDayFacts, year: HolyYear): string {
  return printDateCalls([...year.calls, facts.nextCall]);
}
