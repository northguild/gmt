/**
 * Where 29 February Goes' facts: what the reader asked for, each calendar's dates round 29
 * February of one year, and the days of a leap year's window that a calendar names differently
 * from the year before. No DOM.
 *
 * Every date is a library call. A day is compared with the same ISO month and day one year
 * earlier, as the library subtracts a year. 29 February has no such day and is its own state.
 */
import {
  CUSTOM_PRESET_ID,
  LEAP_PRESETS,
} from "~/data/where-29-february-goes-presets";
import { printCalls } from "./calendrical-text";
import { isoDayWindow } from "./iso-day-window";
import type { LaneDate, LeapLane, LeapLib } from "./where-29-february-goes-lib";
import {
  isoDateOfYear,
  leapYearAtOrBefore,
  typedText,
  yearNumber,
} from "./year-input";

export interface Where29FebruaryGoesArgs {
  year?: number | string;
  preset?: string;
}

export interface LeapState {
  /** The year as typed. */
  year: string;
}

export const isSeeded = (args: Where29FebruaryGoesArgs): boolean =>
  args.year !== undefined || args.preset !== undefined;

/** The year a preset sets; `undefined` for an id the list does not hold. */
export const presetYear = (id: string | undefined): string | undefined =>
  LEAP_PRESETS.find((p) => p.id === id)?.year;

/** The preset whose year the state holds, or the custom entry. */
export const matchPreset = (year: string): string =>
  LEAP_PRESETS.find((p) => p.year === year)?.id ?? CUSTOM_PRESET_ID;

/** A year is kept as typed; with none, the preset's or the year the tool opens on. */
export const readArgs = (
  args: Where29FebruaryGoesArgs,
  opening: string,
): LeapState => ({
  year: typedText(args.year, presetYear(args.preset) ?? opening),
});

export const permalinkOf = ({ year }: LeapState): Record<string, string> => ({
  year,
});

/** How a day's name stands beside the same ISO day's a year before. */
export type DayState = "same" | "different" | "none" | "leap";

export interface LaneReading {
  id: string;
  /** One per day of the window. */
  states: readonly DayState[];
  /** Each day's month code; `""` where the calendar has no date. */
  months: readonly string[];
  /** How many days differ; `null` where no day could be compared. */
  different: number | null;
  /** The first ISO day from which every later day is `same`, or `null`. */
  agreesFrom: string | null;
}

export interface YearReading {
  /** A leap year. */
  year: number;
  dates: readonly string[];
  monthStarts: readonly string[];
  /** The place of 29 February in `dates`. */
  leapIndex: number;
  lanes: readonly LaneReading[];
}

function laneReading(
  lib: LeapLib,
  lane: LeapLane,
  dates: readonly string[],
  leap: string,
): LaneReading {
  const months: string[] = [];
  const states = dates.map((iso): DayState => {
    const now = lane.read(lib, iso).date;
    months.push(now?.monthCode ?? "");
    if (iso === leap) return "leap";
    const before = lane.read(
      lib,
      lib.calendrical.plain.addDate(iso, { years: -1 }),
    ).date;
    if (now === null || before === null) return "none";
    return now.monthCode === before.monthCode && now.day === before.day
      ? "same"
      : "different";
  });
  const last = states.findLastIndex((state) => state !== "same");
  const compared = states.some((s) => s === "same" || s === "different");
  return {
    id: lane.id,
    states,
    months,
    different: compared
      ? states.filter((state) => state === "different").length
      : null,
    agreesFrom: dates[last + 1] ?? null,
  };
}

/** The window of a leap year, 20 February to 20 April, each day read once per calendar. */
export function yearReading(lib: LeapLib, year: number): YearReading {
  const { dates, monthStarts } = isoDayWindow(
    lib.calendrical.plain,
    isoDateOfYear(year, "02-20"),
    isoDateOfYear(year, "04-20"),
  );
  const leap = isoDateOfYear(year, "02-29");
  return {
    year,
    dates,
    monthStarts,
    leapIndex: dates.indexOf(leap),
    lanes: lib.lanes.map((lane) => laneReading(lib, lane, dates, leap)),
  };
}

/** The days a page reads in the year drawn and in the year before. */
export const TABLE_DAYS = [
  { label: "28 Feb", monthDay: "02-28" },
  { label: "29 Feb", monthDay: "02-29" },
  { label: "1 Mar", monthDay: "03-01" },
] as const;

export interface CalendarFacts {
  id: string;
  /** One per `TABLE_DAYS`: the date in the year drawn and in the year before. */
  rows: readonly { now: LaneDate | null; before: LaneDate | null }[];
  /** The date on 29 February of the year drawn; `null` out of range. */
  leapDate: LaneDate | null;
  /** The calls for the three days of the year drawn, one printed line each. */
  calls: string;
}

function calendarFacts(
  lib: LeapLib,
  lane: LeapLane,
  year: number,
): CalendarFacts {
  const read = (y: number, monthDay: string) =>
    lane.read(lib, isoDateOfYear(y, monthDay));
  const now = TABLE_DAYS.map((d) => read(year, d.monthDay));
  return {
    id: lane.id,
    rows: TABLE_DAYS.map((d, i) => ({
      now: now[i]!.date,
      before: read(year - 1, d.monthDay).date,
    })),
    leapDate: now[1]!.date,
    calls: printCalls(now.map((a) => a.call)),
  };
}

export interface LeapFacts {
  year: string;
  /** `null` for text that is no year the library has a date in. */
  asked: number | null;
  /** Whether the year asked has a 29 February. */
  leap: boolean;
  /** The year the lanes draw: the year asked, or the last leap year before it. */
  reading: YearReading | null;
  /** One per lane, for the year the lanes draw; none for a refused year. */
  calendars: readonly CalendarFacts[];
}

interface LeapReport {
  year: number;
  has29February: boolean;
  /** Empty for a common year, which has no 29 February to place. */
  calendars: {
    calendar: string;
    date29February: string | null;
    /** `null` where no day could be compared. */
    differentDays: number | null;
    /** The first ISO day from which every later day of the window reads as the year before. */
    agreesAgainFrom: string | null;
  }[];
}

/** The answer in words a caller can read without the lanes; `null` for a refused year. */
export function leapReport(
  lanes: readonly LeapLane[],
  { asked, leap, reading, calendars }: LeapFacts,
): LeapReport | null {
  if (asked === null) return null;
  return {
    year: asked,
    has29February: leap,
    calendars: leap
      ? lanes.map((lane, i) => ({
          calendar: lane.label,
          date29February: calendars[i]!.leapDate?.text ?? null,
          differentDays: reading!.lanes[i]!.different,
          agreesAgainFrom: reading!.lanes[i]!.agreesFrom,
        }))
      : [],
  };
}

/**
 * The facts of a state. `last` is the reading already drawn: it is reused when it is the year to
 * draw, and it stays drawn under a refused year.
 */
export function leapFacts(
  lib: LeapLib,
  { year }: LeapState,
  last: YearReading | null = null,
): LeapFacts {
  const number = yearNumber(year);
  const drawn = lib.isValidDate(isoDateOfYear(number, "03-01"))
    ? leapYearAtOrBefore(lib.isLeapYear, number)
    : null;
  if (drawn === null) {
    return { year, asked: null, leap: false, reading: last, calendars: [] };
  }
  return {
    year,
    asked: number,
    leap: drawn === number,
    reading: last?.year === drawn ? last : yearReading(lib, drawn),
    calendars: lib.lanes.map((lane) => calendarFacts(lib, lane, drawn)),
  };
}
