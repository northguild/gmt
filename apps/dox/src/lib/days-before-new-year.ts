/**
 * The Days Before New Year's facts: for one ISO year, each Zoroastrian calendar's new year, the
 * days round it, the Gatha days among them and the sentence on the three. No DOM.
 *
 * Every date is a library call (`zoroastrian-reader.ts`). The site counts no month or Gatha days:
 * they are the days the library reads in the calendar's last month code. No calendar is preferred.
 */
import type { ZoroastrianCalendarDate } from "@northguild/gmt";
import {
  CUSTOM_PRESET_ID,
  DAYS_PRESETS,
} from "~/data/days-before-new-year-presets";
import {
  CALENDAR_NAMES,
  GATHA_DAY_NAMES,
  MONTHS,
  projectionLine,
} from "~/data/zoroastrian-calendar";
import { printCalls } from "./calendrical-text";
import { literal } from "./literal";
import type { Call } from "./variant-reader";
import { yearNumber } from "./year-input";
import type { ZoroastrianLib } from "./zoroastrian-lib";
import { datesInIsoYear, VARIANTS } from "./zoroastrian-reader";

/** The window of days drawn round a new year. */
export const DAYS_BEFORE = 16;
const DAYS_AFTER = 4;
export const WINDOW_DAYS = DAYS_BEFORE + 1 + DAYS_AFTER;
const OFFSETS = Array.from({ length: WINDOW_DAYS }, (_, i) => i - DAYS_BEFORE);

/** The month code of the Gatha days: the last the calendar names. */
export const GATHA_MONTH = MONTHS.at(-1)!.code;

/** The year slider's ends; a typed year outside them is still answered. */
export const YEAR_BOUNDS = { min: 1800, max: 2200 } as const;

export interface DaysArgs {
  year?: string | number;
  preset?: string;
}

export interface DaysState {
  /** As typed. */
  year: string;
}

export const isSeeded = (args: DaysArgs): boolean =>
  Object.values(args).some((value) => value !== undefined);

/** The state a preset sets; `undefined` for an id the list does not hold. */
export function presetState(id: string | undefined): DaysState | undefined {
  const preset = DAYS_PRESETS.find((p) => p.id === id);
  return preset && { year: preset.year };
}

/** The preset that holds the state's year, or the custom entry. */
export const matchPreset = ({ year }: DaysState): string =>
  DAYS_PRESETS.find((p) => p.year === year)?.id ?? CUSTOM_PRESET_ID;

/** Text is kept as given, so what the library refuses reopens as it was. */
export function readArgs(args: DaysArgs): DaysState {
  if (args.year !== undefined) return { year: String(args.year) };
  return presetState(args.preset) ?? presetState(DAYS_PRESETS[0].id)!;
}

export const permalinkOf = ({ year }: DaysState): Record<string, string> => ({
  year,
});

/** One day of a window, as the library reads it. */
interface WindowDay {
  iso: string;
  date: ZoroastrianCalendarDate;
}

interface GathaDay {
  iso: string;
  /** The day of the Gatha days, from 1. */
  day: number;
  weekday: string;
}

/** The days of `M13` past the ones every year has are the leap day: the last the data names. */
export const isLeapDay = ({ day }: { day: number }): boolean =>
  day === GATHA_DAY_NAMES.length;

export interface DaysRow {
  variant: (typeof VARIANTS)[number];
  /** The ISO date of the new year in the ISO year; `""` for none to show. */
  newYear: string;
  weekday: string;
  /** The window's days, from `DAYS_BEFORE` before the new year; none without one. */
  days: readonly WindowDay[];
  gatha: readonly GathaDay[];
}

export const EMPTY_YEAR_LINE = "Give a year.";
export const LEAP_LINE = (name: string, year: number, date: string): string =>
  `${name} has a sixth day in ${year}: ${date}.`;
export const ALL_LINE = (year: number): string =>
  `All three calendars have five Gatha days in ${year}.`;
export const TWICE_LINE = (name: string, year: number): string =>
  `${name} has two new years in ${year}; this shows the first.`;
export const NOWHERE_LINE = (year: number): string =>
  `No calendar has a new year to show in ${year}.`;

export interface DaysFacts {
  state: DaysState;
  /**
   * `empty` with no year, `refused` for text the library cannot read as a year, else `read`.
   */
  kind: "empty" | "refused" | "read";
  /** The ISO year, when the typed text is a whole number. */
  year: number | null;
  /** One per calendar, in order; none unless read. */
  rows: readonly DaysRow[];
  /** The sentence under the plates. */
  line: string;
  /** The sentence on projected dates, or `""`. */
  projection: string;
  /** The calls behind the new year and the first and last Gatha days, one printed line each. */
  calls: string;
}

const weekdayOf = (lib: ZoroastrianLib, iso: string): string =>
  lib.calendar.formatDate(iso, "en", { weekday: "long" });

/** Every day of the window round `newYear`, or none when the library lacks one of them. */
function windowOf(
  lib: ZoroastrianLib,
  newYear: string,
  variant: DaysRow["variant"],
): readonly WindowDay[] {
  const days: WindowDay[] = [];
  for (const offset of OFFSETS) {
    const iso = lib.calendar.addDate(newYear, { days: offset });
    const read =
      iso === ""
        ? null
        : lib.zoroastrian.convertDateToZoroastrianCalendar(iso, variant);
    if (read === null) return [];
    days.push({ iso, date: read });
  }
  return days;
}

/** The two calls that gave one day of a window: its date, then its reading. */
const dayCalls = (
  newYear: string,
  offset: number,
  variant: DaysRow["variant"],
  { iso, date }: WindowDay,
): Call[] => [
  {
    call: `addDate(${literal(newYear)}, ${literal({ days: offset })})`,
    result: iso,
  },
  {
    call: `convertDateToZoroastrianCalendar(${literal(iso)}, ${literal(variant)})`,
    result: date,
  },
];

export function daysFacts(lib: ZoroastrianLib, state: DaysState): DaysFacts {
  const typed = yearNumber(state.year);
  const year = Number.isInteger(typed) ? typed : null;
  const none = (kind: "empty" | "refused", line = ""): DaysFacts => ({
    state,
    kind,
    year,
    rows: [],
    line,
    projection: "",
    calls: "",
  });
  if (state.year.trim() === "") return none("empty", EMPTY_YEAR_LINE);
  if (year === null) return none("refused");

  const answers = datesInIsoYear(lib, { year, monthCode: "M01", day: 1 });
  if (answers.every((answer) => answer.calls[0]!.result === null)) {
    return {
      ...none("refused"),
      calls: printCalls(answers.flatMap((answer) => [...answer.calls])),
    };
  }

  const calls: Call[] = [];
  const rows = answers.map(({ variant, dates, calls: made }): DaysRow => {
    calls.push(...made);
    const first = dates[0] ?? "";
    const days = first === "" ? [] : windowOf(lib, first, variant);
    if (days.length === 0) {
      return { variant, newYear: "", weekday: "", days, gatha: [] };
    }
    const gatha = days
      .filter(({ date }) => date.monthCode === GATHA_MONTH)
      .map(({ iso, date }) => ({
        iso,
        day: date.day,
        weekday: weekdayOf(lib, iso),
      }));
    const ends = new Set([gatha[0]?.iso, gatha.at(-1)?.iso]);
    days.forEach((day, i) => {
      if (ends.has(day.iso)) {
        calls.push(...dayCalls(first, OFFSETS[i]!, variant, day));
      }
    });
    return {
      variant,
      newYear: first,
      weekday: weekdayOf(lib, first),
      days,
      gatha,
    };
  });

  const read = rows.filter((row) => row.newYear !== "");
  const leapRow = read.find((row) => row.gatha.some(isLeapDay));
  const sentences: string[] = [];
  if (leapRow !== undefined) {
    const leap = leapRow.gatha.find(isLeapDay)!;
    sentences.push(LEAP_LINE(CALENDAR_NAMES[leapRow.variant], year, leap.iso));
  } else if (read.length === VARIANTS.length) {
    sentences.push(ALL_LINE(year));
  } else if (read.length === 0) {
    sentences.push(NOWHERE_LINE(year));
  }
  for (const { variant, dates } of answers) {
    if (dates.length > 1) {
      sentences.push(TWICE_LINE(CALENDAR_NAMES[variant], year));
    }
  }

  return {
    state,
    kind: "read",
    year,
    rows,
    line: sentences.join(" "),
    projection: projectionLine(year),
    calls: printCalls(calls),
  };
}
