/**
 * When Each Solar Month Begins' facts: one ISO day in five solar calendars, the days of its ISO
 * month and ISO year in each, and where each calendar's months start. The mount and the page's
 * WebMCP tool both read these. No DOM; every date is a library call.
 *
 * A start is a day the library reads as day 1: every day of the year is read and the days of one
 * month are joined into a run. No start is worked out from a month's length.
 */
import type { HinduSolarRule } from "@northguild/gmt";
import { HINDU_SOLAR_MONTHS } from "~/data/hindu-calendars";
import { BIKRAM_SAMBAT_MONTHS } from "~/data/nepal-calendars";
import { isPrediction } from "~/data/nepal-evidence";
import { SOLAR_STARTS_PRESETS } from "~/data/when-each-solar-month-begins-presets";
import type { CalendricalCall } from "./calendrical-adapter-types";
import { printedCall } from "./call-probes";
import { printCalls } from "./calendrical-text";
import { datedPresets, type DatedArgs, type DatedState } from "./dated-presets";
import { isoDayWindow } from "./iso-day-window";
import { isoMonth } from "./iso-month";
import type { MonthNames } from "./month-names";
import { keyedRuns, type KeyedRun } from "./sample-runs";
import type { SolarStartsLib } from "./solar-starts-lib";
import { isoDateOfYear, yearNumber } from "./year-input";

export type SolarStartsArgs = DatedArgs;
export type SolarStartsState = DatedState;

export const { isSeeded, presetDate, matchPreset, readArgs, permalinkOf } =
  datedPresets(SOLAR_STARTS_PRESETS);

export type SolarId = "bengali" | "bikram" | "malayalam" | "odia" | "tamil";

export interface SolarCalendar {
  readonly id: SolarId;
  readonly label: string;
  /** What the calendar's year number counts. */
  readonly yearName: string;
  /** The rule of the Hindu solar functions; `null` for Bikram Sambat, which has its own. */
  readonly rule: HinduSolarRule | null;
  readonly months: MonthNames;
}

/** The five calendars, in the order of their labels. */
export const SOLAR_CALENDARS: readonly SolarCalendar[] = [
  {
    id: "bengali",
    label: "Bengali (West Bengal)",
    yearName: "Bengali San",
    rule: "bengali",
    months: HINDU_SOLAR_MONTHS.bengali,
  },
  {
    id: "bikram",
    label: "Bikram Sambat (Nepal)",
    yearName: "BS",
    rule: null,
    months: BIKRAM_SAMBAT_MONTHS,
  },
  {
    id: "malayalam",
    label: "Malayalam (Kerala)",
    yearName: "Kollam",
    rule: "malayalam",
    months: HINDU_SOLAR_MONTHS.malayalam,
  },
  {
    id: "odia",
    label: "Odia (Odisha)",
    yearName: "Kali",
    rule: "odia",
    months: HINDU_SOLAR_MONTHS.odia,
  },
  {
    id: "tamil",
    label: "Tamil (Tamil Nadu)",
    yearName: "Kali",
    rule: "tamil",
    months: HINDU_SOLAR_MONTHS.tamil,
  },
];

/** One day in one calendar: the fields the library returned. */
interface SolarReading {
  readonly year: number;
  readonly monthCode: string;
  readonly day: number;
  readonly daysInMonth: number;
}

export interface MonthStart {
  /** The ISO day that is day 1. */
  readonly iso: string;
  /** Its ISO day of the month, as the year strip writes it: `14`. */
  readonly isoDay: string;
  readonly year: number;
  readonly monthCode: string;
  /** The days the month has. */
  readonly length: number;
  readonly prediction: boolean;
}

export interface SolarLane {
  readonly calendar: SolarCalendar;
  /** The chosen day; `null` where the calendar has no date. */
  readonly reading: SolarReading | null;
  /** The days of the chosen ISO month, joined by calendar month; an empty key is no date. */
  readonly runs: readonly KeyedRun[];
  /** The start inside the chosen ISO month, where there is one. */
  readonly start: MonthStart | null;
  /** The starts of the chosen ISO year, in order. */
  readonly starts: readonly MonthStart[];
  /** The chosen day has no official calendar in the library. */
  readonly prediction: boolean;
}

export type SolarStarts =
  | {
      readonly kind: "ok";
      readonly date: string;
      /** The ISO year of the chosen day, as the library writes it. */
      readonly isoYear: string;
      /** The ISO dates of the chosen month and of its year. */
      readonly month: readonly string[];
      readonly year: readonly string[];
      /** The dates of `year` that are the first of an ISO month. */
      readonly monthStarts: readonly string[];
      readonly lanes: readonly SolarLane[];
      /** The calls made for the chosen day, one printed line each. */
      readonly calls: string;
    }
  | { readonly kind: "refused"; readonly calls: string };

/** The facts of a day the library took as a date. */
export type SolarMonths = Extract<SolarStarts, { kind: "ok" }>;

/** Each day's readings in the order of `SOLAR_CALENDARS`. */
export type DayReadings = readonly (SolarReading | null)[];

const convertName = (calendar: SolarCalendar): string =>
  calendar.rule === null
    ? "convertDateToBikramSambatCalendar"
    : "convertDateToHinduSolarCalendar";

/** One calendar's reading of a day, with what the library returned and the arguments given. */
function readOne(
  lib: SolarStartsLib,
  iso: string,
  calendar: SolarCalendar,
): { reading: SolarReading | null; call: () => CalendricalCall } {
  const returned =
    calendar.rule === null
      ? lib.bikram.convertDateToBikramSambatCalendar(iso)
      : lib.hindu.convertDateToHinduSolarCalendar(iso, calendar.rule);
  return {
    reading: returned,
    call: () =>
      printedCall(
        convertName(calendar),
        calendar.rule === null ? [iso] : [iso, calendar.rule],
        returned,
      ),
  };
}

/** The day a month starts on, built from its year and month code. */
function buildStart(
  lib: SolarStartsLib,
  calendar: SolarCalendar,
  start: MonthStart,
): CalendricalCall {
  const { year, monthCode } = start;
  if (calendar.rule === null) {
    const args = [year, monthCode, 1] as const;
    return printedCall(
      "buildDateFromBikramSambatCalendarYear",
      args,
      lib.bikram.buildDateFromBikramSambatCalendarYear(...args),
    );
  }
  const args = [year, monthCode, 1, calendar.rule] as const;
  return printedCall(
    "buildDateFromHinduSolarCalendarYear",
    args,
    lib.hindu.buildDateFromHinduSolarCalendarYear(...args),
  );
}

/** Reads each day not yet in `known`. */
function readDays(
  lib: SolarStartsLib,
  dates: readonly string[],
  known: Map<string, DayReadings>,
): void {
  for (const iso of dates) {
    if (known.has(iso)) continue;
    known.set(
      iso,
      SOLAR_CALENDARS.map((calendar) => readOne(lib, iso, calendar).reading),
    );
  }
}

const monthKey = (r: SolarReading | null | undefined): string =>
  r ? `${r.year} ${r.monthCode}` : "";

const runsOf = (
  dates: readonly string[],
  keyOf: (iso: string) => string,
): KeyedRun[] => keyedRuns(dates, keyOf, (_, key) => key);

function startsIn(
  lib: SolarStartsLib,
  calendar: SolarCalendar,
  dates: readonly string[],
  readingOf: (iso: string) => SolarReading | null,
): MonthStart[] {
  return runsOf(dates, (iso) => monthKey(readingOf(iso))).flatMap((run) => {
    const iso = dates[run.from]!;
    const reading = readingOf(iso);
    if (reading === null || reading.day !== 1) return [];
    return [
      {
        iso,
        isoDay: lib.parseDayFromDate(iso),
        year: reading.year,
        monthCode: reading.monthCode,
        length: reading.daysInMonth,
        prediction:
          calendar.rule === null && isPrediction(lib.isAfterDate, iso),
      },
    ];
  });
}

/** The first and last day of the ISO year that holds `date`. */
function yearOf(lib: SolarStartsLib, date: string) {
  const isoYear = lib.calendar.parseYearFromCalendarDate(date);
  const year = yearNumber(isoYear);
  return {
    isoYear,
    ...isoDayWindow(
      lib.days,
      isoDateOfYear(year, "01-01"),
      isoDateOfYear(year, "12-31"),
    ),
  };
}

/**
 * The day `iso` in the five calendars, with its month and year. `refused` is text the library
 * takes for no date. `known` keeps each day read, so a day in the same year reads nothing twice.
 */
export function startsOf(
  lib: SolarStartsLib,
  iso: string,
  known = new Map<string, DayReadings>(),
): SolarStarts {
  const read = SOLAR_CALENDARS.map((calendar) => readOne(lib, iso, calendar));
  const calls = read.map((r) => r.call());
  const shownMonth = isoMonth(lib.calendar, iso);
  if (shownMonth === null) {
    return { kind: "refused", calls: printCalls(calls) };
  }
  const month = shownMonth.dates.map((d) => d.iso);
  const window = yearOf(lib, iso);
  readDays(lib, [...window.dates, ...month], known);

  const lanes = SOLAR_CALENDARS.map((calendar, i): SolarLane => {
    const readingOf = (day: string) => known.get(day)?.[i] ?? null;
    const predicted = (day: string) =>
      calendar.rule === null && isPrediction(lib.isAfterDate, day);
    const starts = startsIn(lib, calendar, window.dates, readingOf);
    const start = starts.find((s) => month.includes(s.iso)) ?? null;
    if (start !== null) calls.push(buildStart(lib, calendar, start));
    return {
      calendar,
      reading: read[i]!.reading,
      // A predicted stretch is a run of its own.
      runs: runsOf(month, (day) => {
        const key = monthKey(readingOf(day));
        return key !== "" && predicted(day) ? `${key} prediction` : key;
      }),
      start,
      starts,
      prediction: read[i]!.reading !== null && predicted(iso),
    };
  });

  return {
    kind: "ok",
    date: iso,
    isoYear: window.isoYear,
    month,
    year: window.dates,
    monthStarts: window.monthStarts,
    lanes,
    calls: printCalls(calls),
  };
}

/** The facts as the page's WebMCP tool returns them. */
export function solarResult(facts: SolarStarts) {
  if (facts.kind === "refused") return facts;
  return {
    kind: facts.kind,
    lanes: facts.lanes.map(
      ({ calendar, reading, start, starts, prediction }) => ({
        calendar: calendar.id,
        label: calendar.label,
        reading,
        start,
        starts,
        prediction,
      }),
    ),
    calls: facts.calls,
  };
}
