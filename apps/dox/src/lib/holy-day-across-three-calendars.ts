/**
 * Holy Day Across Three Calendars' library reads: one holy day of an ISO year in the Khmer, Lao
 * and Thai calendars, the days between the three dates, the month runs under the lanes and the
 * next year in which the dates differ. No DOM; the mount, the chat tool and the WebMCP tool call
 * the same functions.
 *
 * Each calendar's date is three calls: the lunar year of 1 July of the ISO year, which says
 * whether that year has the extra month; the date built from that year, the holy day's month code
 * and its day; and the date's weekday.
 */
import {
  HOLY_CALENDARS,
  HOLY_DAY_OF_MONTH,
  OTHER_DAY,
  type HolyCalendar,
  type HolyDayChoice,
} from "~/data/holy-day-across-three-calendars-presets";
import { fieldOf, monthCodeOf, readCall } from "./calendrical-calls";
import type { CalendricalLib } from "./calendrical-lib";
import { NO_CALENDAR_DATE_LABEL } from "./calendrical-text";
import { isoDayWindow, type IsoDayWindow } from "./iso-day-window";
import { literal } from "./literal";
import { keyedRuns, type KeyedRun } from "./sample-runs";
import { INTEGER, isoDateOfYear, yearNumber } from "./year-input";

/** The controls as typed. `monthCode` and `dayOfMonth` are read only for "Another day". */
export interface HolyInput {
  day: HolyDayChoice;
  year: string;
  monthCode: string;
  dayOfMonth: string;
}

export interface CountryDay {
  id: HolyCalendar["id"];
  calendar: string;
  country: string;
  /** The ISO date, or `""` where this calendar has no such date. */
  iso: string;
  weekday: string;
  monthCode: string;
  /** The days after the earliest of the dates, or `null` with no date. */
  after: number | null;
  calls: readonly { call: string; result: string | number | null }[];
}

export type HolyFacts =
  | { kind: "refused" }
  | {
      kind: "ready";
      /** The ISO year the dates were looked for in. */
      year: number;
      countries: readonly CountryDay[];
      /** The days from the earliest date to the latest, or `null` with fewer than two dates. */
      spread: number | null;
    };

const WEEKDAY = { weekday: "long" } as const;

function countryDay(
  lib: CalendricalLib,
  c: HolyCalendar,
  input: HolyInput,
  year: number,
): CountryDay {
  const adapter = lib.adapters[c.id];
  const read = adapter.read(isoDateOfYear(year, "07-01"));
  const day: CountryDay = {
    id: c.id,
    calendar: c.label,
    country: c.country,
    iso: "",
    weekday: "",
    monthCode: "",
    after: null,
    calls: [],
  };
  if (read.kind === "refused") {
    return { ...day, calls: [{ call: read.call, result: null }] };
  }
  const leap = fieldOf(read.fields, "inLeapYear") === "true";
  const monthCode =
    input.day === OTHER_DAY
      ? input.monthCode
      : c.months[input.day][leap ? 1 : 0];
  const dayOfMonth =
    input.day === OTHER_DAY ? Number(input.dayOfMonth) : HOLY_DAY_OF_MONTH;
  const built = adapter.buildFromYear(
    Number(fieldOf(read.fields, "year")),
    monthCode,
    dayOfMonth,
  );
  const iso = String(built.result);
  const calls = [readCall(read), built];
  if (iso === "") return { ...day, monthCode, calls };
  const weekday = lib.plain.formatDate(iso, "en", WEEKDAY);
  return {
    ...day,
    monthCode,
    iso,
    weekday,
    calls: [
      ...calls,
      {
        call: `formatDate(${literal(iso)}, "en", ${literal(WEEKDAY)})`,
        result: weekday,
      },
    ],
  };
}

/** The days from `from` to `to`; the library's `null` cannot arise for two dates it wrote. */
const daysFrom = (lib: CalendricalLib, from: string, to: string): number =>
  Number(lib.plain.diffDate(from, to, "days"));

/** The holy day of the year in the three calendars, or `refused` for typed text that is no number. */
export function holyDayFacts(lib: CalendricalLib, input: HolyInput): HolyFacts {
  const year = yearNumber(input.year);
  if (
    !Number.isInteger(year) ||
    (input.day === OTHER_DAY && !INTEGER.test(input.dayOfMonth.trim()))
  ) {
    return { kind: "refused" };
  }
  const found = HOLY_CALENDARS.map((c) => countryDay(lib, c, input, year));
  const dates = found.flatMap((c) => (c.iso === "" ? [] : [c.iso]));
  const first = dates.reduce(
    (a, b) => (daysFrom(lib, a, b) < 0 ? b : a),
    dates[0] ?? "",
  );
  const countries = found.map((c) => {
    if (c.iso === "") return c;
    const after = daysFrom(lib, first, c.iso);
    return {
      ...c,
      after,
      calls: [
        ...c.calls,
        {
          call: `diffDate(${literal(first)}, ${literal(c.iso)}, "days")`,
          result: after,
        },
      ],
    };
  });
  return {
    kind: "ready",
    year,
    countries,
    spread:
      dates.length < 2 ? null : Math.max(...countries.map((c) => c.after ?? 0)),
  };
}

const listed = (days: readonly CountryDay[]): string => {
  const names = days.map((d) => d.country);
  const last = names.pop()!;
  return names.length === 0 ? last : `${names.join(", ")} and ${last}`;
};

type ReadyFacts = Extract<HolyFacts, { kind: "ready" }>;

/** Which countries share a date, and how far the others are from them. */
export function sentenceOf(facts: ReadyFacts): string {
  const dated = facts.countries.filter((c) => c.after !== null);
  if (dated.length === 0) return NO_CALENDAR_DATE_LABEL;
  if (dated.length === 1) return `Only ${dated[0]!.country} has a date here`;
  // The largest group of one date first; among equals, the earliest.
  const groups = [...new Set(dated.map((c) => c.after!))]
    .sort((a, b) => a - b)
    .map((after) => dated.filter((c) => c.after === after))
    .sort((a, b) => b.length - a.length);
  const [main, ...others] = groups as [CountryDay[], ...CountryDay[][]];
  if (others.length === 0) {
    return main.length === facts.countries.length
      ? "Same day in all three"
      : `${listed(main)} on the same day`;
  }
  const head =
    main.length > 1 ? `${listed(main)} on the same day` : listed(main);
  const tail = others.map((group) => {
    const by = group[0]!.after! - main[0]!.after!;
    const n = Math.abs(by);
    return `${listed(group)} ${n} ${n === 1 ? "day" : "days"} ${by > 0 ? "later" : "earlier"}`;
  });
  return [head, ...tail].join("; ");
}

/** How many years a search for a differing year reads. */
export const SEARCH_YEARS = 40;

type YearSearch =
  | { kind: "found"; year: number }
  | { kind: "none" }
  | { kind: "stopped" };

/**
 * The next year, forward (1) or back (-1), in which two of the dates that exist are not equal.
 * One slicer turn a year; `signal` stops it.
 */
export async function nextDifferingYear(
  lib: CalendricalLib,
  input: HolyInput,
  direction: 1 | -1,
  slicer: { turn(): Promise<void> },
  signal: AbortSignal,
): Promise<YearSearch> {
  const from = yearNumber(input.year);
  for (let step = 1; step <= SEARCH_YEARS; step++) {
    await slicer.turn();
    if (signal.aborted) return { kind: "stopped" };
    const year = from + step * direction;
    const facts = holyDayFacts(lib, { ...input, year: String(year) });
    if (facts.kind === "ready" && (facts.spread ?? 0) > 0) {
      return { kind: "found", year };
    }
  }
  return { kind: "none" };
}

export interface YearStrip {
  window: IsoDayWindow;
  /** The short month name the library writes for each month start. */
  labels: ReadonlyMap<string, string>;
  /** Each calendar's months over the window, by calendar id. */
  runs: ReadonlyMap<string, readonly KeyedRun[]>;
}

/**
 * The lanes' days for an ISO year: 1 November of the year before to 31 December, cut into each
 * calendar's months. `null` for a year that is no integer or runs past the library's range.
 */
export function yearStrip(
  lib: CalendricalLib,
  yearText: string,
): YearStrip | null {
  const year = yearNumber(yearText);
  if (!Number.isInteger(year)) return null;
  const window = isoDayWindow(
    lib.plain,
    isoDateOfYear(year - 1, "11-01"),
    isoDateOfYear(year, "12-31"),
  );
  if (window.dates.length === 0) return null;
  return {
    window,
    labels: new Map(
      window.monthStarts.map((iso) => [
        iso,
        lib.plain.formatDate(iso, "en", { month: "short" }),
      ]),
    ),
    runs: new Map(
      HOLY_CALENDARS.map(({ id }) => {
        const adapter = lib.adapters[id];
        return [
          id,
          keyedRuns(
            window.dates,
            (iso) => monthCodeOf(adapter, iso),
            (_iso, code) => code,
          ),
        ];
      }),
    ),
  };
}
