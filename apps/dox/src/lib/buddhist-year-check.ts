/**
 * Buddhist Year Check's library reads: the Buddhist year number of one day in the Khmer, Lao and
 * Thai lunar calendars and in the software calendar id `buddhist`, and an ISO year read day by day
 * for the days on which a number changes. No DOM; the mount, the chat tool and the WebMCP tool
 * call the same functions.
 *
 * Every number is one the library returned. A change day is the first day of a run of one number,
 * found by reading each day, never by a rule.
 */
import {
  HOLY_CALENDARS,
  type HolyCalendar,
} from "~/data/holy-day-across-three-calendars-presets";
import { loadCalendarLib, type CalendarLib } from "./calendar-lib";
import { fieldOf, readCall } from "./calendrical-calls";
import {
  loadCalendricalLib,
  type CalendricalCall,
  type CalendricalLib,
} from "./calendrical-lib";
import { NO_CALENDAR_DATE } from "./calendrical-text";
import { isoDayWindow, type IsoDayWindow } from "./iso-day-window";
import { literal } from "./literal";
import { keyedRuns, type KeyedRun } from "./sample-runs";
import { isoDateOfYear } from "./year-input";

export type BuddhistLib = CalendricalLib & {
  calendar: Pick<
    CalendarLib,
    "convertDateToCalendar" | "parseYearFromCalendarDate" | "isValidDate"
  >;
};

export async function loadBuddhistLib(): Promise<BuddhistLib> {
  const [calendrical, calendar] = await Promise.all([
    loadCalendricalLib(),
    loadCalendarLib(),
  ]);
  return { ...calendrical, calendar };
}

const SOFTWARE_NAME = "the software calendar";

export interface CalendarYear {
  id: HolyCalendar["id"];
  calendar: string;
  country: string;
  /** The Buddhist year number, or `null` where this calendar has no date. */
  buddhistYear: number | null;
  /** The library's lunar `year`, which `buildDateFrom…CalendarYear` takes. */
  year: number | null;
  /** A refused reading prints `null`. */
  calls: readonly { call: string; result: string | number | null }[];
}

export type BuddhistFacts =
  | { kind: "refused" }
  | {
      kind: "ready";
      date: string;
      calendars: readonly CalendarYear[];
      /** The number of the software calendar `buddhist`. */
      software: number | null;
    };

/** The software calendar's number for `iso`, with the two calls that read it. */
function softwareYear(
  lib: BuddhistLib,
  iso: string,
): { number: number | null; calls: CalendricalCall[] } {
  const converted = lib.calendar.convertDateToCalendar(iso, "buddhist");
  const number = lib.calendar.parseYearFromCalendarDate(converted);
  return {
    number: number === null || converted === "" ? null : Number(number),
    calls: [
      {
        call: `convertDateToCalendar(${literal(iso)}, "buddhist")`,
        result: converted,
      },
      {
        call: `parseYearFromCalendarDate(${literal(converted)})`,
        result: number,
      },
    ],
  };
}

function calendarYear(
  lib: BuddhistLib,
  c: HolyCalendar,
  iso: string,
): CalendarYear {
  const adapter = lib.adapters[c.id];
  const read = adapter.read(iso);
  const base = { id: c.id, calendar: c.calendar, country: c.country };
  if (read.kind === "refused") {
    return {
      ...base,
      buddhistYear: null,
      year: null,
      calls: [{ call: read.call, result: null }],
    };
  }
  const year = Number(fieldOf(read.fields, "year"));
  return {
    ...base,
    buddhistYear: Number(fieldOf(read.fields, "buddhistYear")),
    year,
    calls: [
      readCall(read),
      adapter.buildFromYear(
        year,
        fieldOf(read.fields, "monthCode"),
        Number(fieldOf(read.fields, "day")),
      ),
    ],
  };
}

/** The four year numbers of `date`, or `refused` for typed text that is no ISO date. */
export function buddhistYearFacts(
  lib: BuddhistLib,
  date: string,
): BuddhistFacts {
  if (!lib.calendar.isValidDate(date)) return { kind: "refused" };
  const software = softwareYear(lib, date);
  return {
    kind: "ready",
    date,
    software: software.number,
    calendars: HOLY_CALENDARS.map((c) => {
      const read = calendarYear(lib, c, date);
      return { ...read, calls: [...read.calls, ...software.calls] };
    }),
  };
}

type ReadyFacts = Extract<BuddhistFacts, { kind: "ready" }>;

/** How a number stands against the software calendar's: "same as buddhist", "one more"… */
export function differenceWords(n: number, software: number): string {
  const by = n - software;
  if (by === 0) return "same as buddhist";
  const size = Math.abs(by) === 1 ? "one" : String(Math.abs(by));
  return `${size} ${by > 0 ? "more" : "less"}`;
}

const listed = (names: readonly string[]): string =>
  names.length < 2
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

/** Which calendars read the software calendar's number on this day, and which differ. */
export function sentenceOf(facts: ReadyFacts): string {
  const dated = facts.calendars.filter((c) => c.buddhistYear !== null);
  const missing = facts.calendars.filter((c) => c.buddhistYear === null);
  const without =
    missing.length === 0
      ? ""
      : ` ${listed(missing.map((c) => c.calendar))}: ${NO_CALENDAR_DATE}.`;
  if (dated.length === 0 || facts.software === null) return without.trim();
  const software = facts.software;
  const groups = [...new Set(dated.map((c) => c.buddhistYear! - software))]
    // The calendars that differ come first.
    .sort((a, b) => Number(a === 0) - Number(b === 0))
    .map((by) => dated.filter((c) => c.buddhistYear! - software === by));
  const clauses = groups.map((group, i) => {
    const names = listed(group.map((c) => c.calendar));
    const verb = group.length === 1 ? "is" : "are";
    const by = group[0]!.buddhistYear! - software;
    const against = i === 0 ? ` ${SOFTWARE_NAME} on this day` : "";
    if (by === 0) {
      return `${names} ${verb} the same${i === 0 ? ` as${against}` : ""}`;
    }
    return `${names} ${verb} ${differenceWords(by, 0)}${i === 0 ? ` than${against}` : ""}`;
  });
  return `${clauses.join("; ")}.${without}`;
}

/** One line for a calendar whose two year numbers a reader must not mix up. */
export const yearNumbersLine = (c: CalendarYear): string =>
  c.year === null
    ? NO_CALENDAR_DATE
    : `Lunar year ${c.year}, Buddhist year ${c.buddhistYear}`;

export interface YearChange {
  iso: string;
  /** The calendars whose number is new on this day. */
  names: readonly string[];
}

export interface BuddhistYearRuns {
  year: number;
  window: IsoDayWindow;
  /** The short month name the library writes for each month start. */
  labels: ReadonlyMap<string, string>;
  /** Each calendar's runs of one number over the ISO year, by calendar id; `""` is no date. */
  runs: ReadonlyMap<string, readonly KeyedRun[]>;
  /** The software calendar's number, the same on every day of an ISO year. */
  software: number | null;
  /** The days of the year on which any of the four numbers is new, in order. */
  changes: readonly YearChange[];
}

/** The days of an ISO year; empty when the library cannot write them. */
export const yearWindow = (lib: CalendricalLib, year: number): IsoDayWindow =>
  isoDayWindow(
    lib.plain,
    isoDateOfYear(year, "01-01"),
    isoDateOfYear(year, "12-31"),
  );

const numberKey = (lib: BuddhistLib, c: HolyCalendar, iso: string): string => {
  const read = lib.adapters[c.id].read(iso);
  return read.kind === "refused" ? "" : fieldOf(read.fields, "buddhistYear");
};

/** Whether a number changed. The first day of a range has no number before it, so it is no change. */
const isNewNumber = (before: string, now: string): boolean =>
  before !== "" && now !== "" && before !== now;

/** The numbers that are new on `iso`, against the day before; `undefined` when none is. */
function changeOn(lib: BuddhistLib, iso: string): YearChange | undefined {
  const before = lib.plain.subtractDate(iso, { days: 1 });
  const names: string[] = HOLY_CALENDARS.filter((c) =>
    isNewNumber(numberKey(lib, c, before), numberKey(lib, c, iso)),
  ).map((c) => c.calendar);
  if (softwareYear(lib, before).number !== softwareYear(lib, iso).number) {
    names.push(SOFTWARE_NAME);
  }
  return names.length === 0 ? undefined : { iso, names };
}

/**
 * Reads every day of an ISO year in the three calendars, one slicer turn a day; `signal` stops it
 * and the result is `null`.
 */
export async function buddhistYearRuns(
  lib: BuddhistLib,
  year: number,
  slicer: { turn(): Promise<void> },
  signal: AbortSignal,
): Promise<BuddhistYearRuns | null> {
  const window = yearWindow(lib, year);
  if (window.dates.length === 0) return null;
  const keys = new Map<string, Map<string, string>>(
    HOLY_CALENDARS.map((c) => [c.id, new Map<string, string>()]),
  );
  for (const iso of window.dates) {
    await slicer.turn();
    if (signal.aborted) return null;
    for (const c of HOLY_CALENDARS) {
      keys.get(c.id)!.set(iso, numberKey(lib, c, iso));
    }
  }
  const runs = new Map(
    HOLY_CALENDARS.map(({ id }) => [
      id as string,
      keyedRuns(
        window.dates,
        (iso) => keys.get(id)!.get(iso)!,
        (_iso, key) => key,
      ),
    ]),
  );
  const first = window.dates[0]!;
  const software = softwareYear(lib, first).number;
  const changed = new Map<string, string[]>();
  const change = (iso: string, name: string): void => {
    changed.set(iso, [...(changed.get(iso) ?? []), name]);
  };
  for (const name of changeOn(lib, first)?.names ?? []) change(first, name);
  for (const c of HOLY_CALENDARS) {
    const own = runs.get(c.id)!;
    own.forEach((run, i) => {
      if (i > 0 && isNewNumber(own[i - 1]!.key, run.key)) {
        change(window.dates[run.from]!, c.calendar);
      }
    });
  }
  return {
    year,
    window,
    labels: new Map(
      window.monthStarts.map((iso) => [
        iso,
        lib.plain.formatDate(iso, "en", { month: "short" }),
      ]),
    ),
    runs,
    software,
    changes: [...changed]
      .map(([iso, names]) => ({ iso, names }))
      .sort((a, b) => (a.iso < b.iso ? -1 : 1)),
  };
}

/** The first change after `date` (1) or the last one before it (-1) in the year read. */
export const changeFrom = (
  runs: BuddhistYearRuns,
  date: string,
  direction: 1 | -1,
): YearChange | undefined =>
  direction === 1
    ? runs.changes.find((c) => c.iso > date)
    : runs.changes.findLast((c) => c.iso < date);

/**
 * The next change after `date`, a day of the year read. Where that year holds no later one it is
 * looked for on 1 January of the next year, read from the library: the software calendar takes a
 * new number that day, so no change can come later than it.
 */
export function nextChange(
  lib: BuddhistLib,
  runs: BuddhistYearRuns,
  date: string,
): YearChange | undefined {
  const here = changeFrom(runs, date, 1);
  if (here !== undefined) return here;
  const newYear = isoDateOfYear(runs.year + 1, "01-01");
  return lib.calendar.isValidDate(newYear) ? changeOn(lib, newYear) : undefined;
}

export const changeLine = (c: YearChange): string =>
  `Next change: ${c.iso}, ${listed(c.names)}.`;
