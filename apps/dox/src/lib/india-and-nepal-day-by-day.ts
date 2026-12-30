/**
 * India and Nepal, Day by Day's facts: one civil day in the Hindu lunisolar calendar and in Nepal
 * Sambat, the Nepal Sambat month that holds it, and every day the two differ. The mount and the
 * page's WebMCP tool both read these. No DOM; every date is a library call.
 *
 * A day differs when the half or the lunar day differs. A repeated day alone is no difference,
 * and month codes are never compared: each calendar numbers its months from its own new year.
 */
import { NEPAL_SAMBAT_RANGE } from "~/data/calendar-ranges";
import { isPrediction } from "~/data/nepal-evidence";
import {
  INDIA_NEPAL_DEFAULT,
  INDIA_NEPAL_PRESETS,
  INDIA_NEPAL_YEARS,
} from "~/data/india-and-nepal-day-by-day-presets";
import { printedCall } from "./call-probes";
import { printCalls } from "./calendrical-text";
import { datedPresets, type DatedArgs, type DatedState } from "./dated-presets";
import type { IndiaNepalLib } from "./india-and-nepal-day-by-day-lib";
import { isoDayWindow } from "./iso-day-window";
import { railOf, type LunarDay, type RailNode } from "./lunar-day-rail";
import { hinduLunisolarReading, nepalSambatReading } from "./lunisolar-reading";
import { keyedRuns, type KeyedRun } from "./sample-runs";
import { isoDateOfYear } from "./year-input";

export type IndiaNepalArgs = DatedArgs;
export type IndiaNepalState = DatedState;

const presets = datedPresets(INDIA_NEPAL_PRESETS);
export const { isSeeded, permalinkOf } = presets;

/** The preset's day; `undefined` for an id the list does not hold. */
export const presetDate = (id: string | undefined): string | undefined =>
  presets.presetDate(id, "");
export const matchPreset = (date: string): string =>
  presets.matchPreset(date, "");
export const readArgs = (args: IndiaNepalArgs): IndiaNepalState =>
  presets.readArgs(args, INDIA_NEPAL_DEFAULT.date!);

/** The Hindu lunisolar reckoning read here. The other two print the same half and day. */
const RECKONING = "shaka-amanta";

/** The sentence said wherever a year of Nepal Sambat has no length. */
export const NO_YEAR_LENGTH = "The library gives no length for this year.";

/** One civil day as each calendar reads it; `null` where a calendar has no date. */
export interface DayPair {
  readonly india: LunarDay | null;
  readonly nepal: LunarDay | null;
}

/** A civil day both calendars read. */
interface SharedDay {
  readonly iso: string;
  readonly india: LunarDay;
  readonly nepal: LunarDay;
  readonly differs: boolean;
  /** Nepal's reading of the day is a prediction. */
  readonly prediction: boolean;
}

const differsBetween = (india: LunarDay, nepal: LunarDay): boolean =>
  india.half !== nepal.half || india.day !== nepal.day;

export type DayFacts =
  | (SharedDay & { readonly kind: "ok"; readonly calls: string })
  | {
      /** A date the tool does not read: Nepal Sambat has none for it. */
      readonly kind: "outside";
      readonly iso: string;
      readonly india: LunarDay | null;
      readonly calls: string;
    }
  | { readonly kind: "refused"; readonly calls: string };

function pairOf(
  lib: IndiaNepalLib,
  iso: string,
  known: Map<string, DayPair>,
): DayPair {
  let pair = known.get(iso);
  if (pair === undefined) {
    pair = {
      india: hinduLunisolarReading(
        lib.hindu.convertDateToHinduLunisolarCalendar,
        iso,
        RECKONING,
      ),
      nepal: nepalSambatReading(
        lib.nepal.convertDateToNepalSambatCalendar,
        iso,
      ),
    };
    known.set(iso, pair);
  }
  return pair;
}

const sharedDay = (
  lib: IndiaNepalLib,
  iso: string,
  { india, nepal }: DayPair,
): SharedDay | null =>
  india === null || nepal === null
    ? null
    : {
        iso,
        india,
        nepal,
        differs: differsBetween(india, nepal),
        prediction: isPrediction(lib.isAfterDate, iso),
      };

/** Both conversions of the day and, for a day each reads, both builds of it again. */
function callsOf(lib: IndiaNepalLib, iso: string): string {
  const india = lib.hindu.convertDateToHinduLunisolarCalendar(iso, RECKONING);
  const nepal = lib.nepal.convertDateToNepalSambatCalendar(iso);
  const calls = [
    printedCall("convertDateToHinduLunisolarCalendar", [iso, RECKONING], india),
    printedCall("convertDateToNepalSambatCalendar", [iso], nepal),
  ];
  if (india !== null && nepal !== null) {
    const indiaArgs = [
      india.year,
      india.monthCode,
      india.fortnight,
      india.day,
      RECKONING,
      { repeatedDay: india.repeatedDay },
    ] as const;
    const nepalArgs = [
      nepal.year,
      nepal.monthCode,
      nepal.fortnight,
      nepal.day,
      { repeatedDay: nepal.repeatedDay },
    ] as const;
    calls.push(
      printedCall(
        "buildDateFromHinduLunisolarCalendarYear",
        indiaArgs,
        lib.hindu.buildDateFromHinduLunisolarCalendarYear(...indiaArgs),
      ),
      printedCall(
        "buildDateFromNepalSambatCalendarYear",
        nepalArgs,
        lib.nepal.buildDateFromNepalSambatCalendarYear(...nepalArgs),
      ),
    );
  }
  return printCalls(calls);
}

/** The chosen day in both calendars. `refused` is text the library takes for no date. */
export function dayOf(
  lib: IndiaNepalLib,
  iso: string,
  known = new Map<string, DayPair>(),
): DayFacts {
  const calls = callsOf(lib, iso);
  if (!lib.calendar.isValidDate(iso)) return { kind: "refused", calls };
  const pair = pairOf(lib, iso, known);
  const day = sharedDay(lib, iso, pair);
  return day === null
    ? { kind: "outside", iso, india: pair.india, calls }
    : { kind: "ok", ...day, calls };
}

// ---------------------------------------------------------------------------
// The month
// ---------------------------------------------------------------------------

/**
 * The date a Nepal Sambat month from `date`, for the month arrows. Where that day falls outside
 * the range but its month is partly inside it, the range's first or last day; `""` in the range's
 * first or last month, and for a date Nepal Sambat does not read.
 */
export function monthStepOf(
  lib: IndiaNepalLib,
  date: string,
  months: -1 | 1,
): string {
  const to = lib.nepal.addDateInNepalSambatCalendar(date, { months });
  if (to !== "") return to;
  const monthOfDay = (iso: string): string => {
    const day = lib.nepal.convertDateToNepalSambatCalendar(iso);
    return day === null ? "" : `${day.year} ${day.monthCode}`;
  };
  const edge = months < 0 ? NEPAL_SAMBAT_RANGE.first : NEPAL_SAMBAT_RANGE.last;
  const here = monthOfDay(date);
  return here === "" || here === monthOfDay(edge) ? "" : edge;
}

interface MonthDay extends SharedDay {
  /** The ISO day of the month, such as `20`. */
  readonly isoDay: string;
}

export interface MonthFacts {
  readonly year: number;
  readonly monthCode: string;
  readonly days: readonly MonthDay[];
  readonly rails: {
    readonly india: readonly RailNode[];
    readonly nepal: readonly RailNode[];
  };
}

/** A span wider than any lunar month, either side of a day, to find the month's days in. */
const REACH = 31;

/**
 * The Nepal Sambat month that holds `iso`: its civil days, as the library reads them one by one,
 * and each calendar's lunar days over them. `null` where Nepal Sambat has no date.
 */
export function monthOf(
  lib: IndiaNepalLib,
  iso: string,
  known = new Map<string, DayPair>(),
): MonthFacts | null {
  const chosen = lib.calendar.isValidDate(iso)
    ? pairOf(lib, iso, known).nepal
    : null;
  if (chosen === null) return null;
  const { dates } = isoDayWindow(
    lib.days,
    lib.calendar.addDate(iso, { days: -REACH }),
    lib.calendar.addDate(iso, { days: REACH }),
  );
  const inMonth = dates.map((date) => {
    const { nepal } = pairOf(lib, date, known);
    return nepal?.year === chosen.year && nepal.monthCode === chosen.monthCode;
  });
  const start = inMonth.indexOf(true);
  const stop = inMonth.lastIndexOf(true);
  const days = dates.slice(start, stop + 1).flatMap((date) => {
    const day = sharedDay(lib, date, pairOf(lib, date, known));
    return day === null ? [] : [{ ...day, isoDay: lib.parseDayFromDate(date) }];
  });
  const beside = (at: number): DayPair | null => {
    const date = dates[at];
    return date === undefined ? null : pairOf(lib, date, known);
  };
  const before = beside(start - 1);
  const after = beside(stop + 1);
  // A calendar with no date either side starts or ends its range there.
  const rail = (side: "india" | "nepal") =>
    railOf(days, side, before?.[side] ?? null, after?.[side] ?? null);
  return {
    year: chosen.year,
    monthCode: chosen.monthCode,
    days,
    rails: { india: rail("india"), nepal: rail("nepal") },
  };
}

// ---------------------------------------------------------------------------
// Every day of the range
// ---------------------------------------------------------------------------

/** What a day of an ISO year is, for the overview's stretches. */
type DayKind = "same" | "differs" | "";

export interface OverviewYear {
  /** The ISO year, as the library writes it. */
  readonly year: string;
  readonly dates: readonly string[];
  readonly monthStarts: readonly string[];
  /** The year's days joined by `DayKind`, which is each run's key. */
  readonly runs: readonly KeyedRun[];
  readonly differing: readonly SharedDay[];
  /** The places in `dates` of the first and last predicted day; `null` in a year with none. */
  readonly predicted: { readonly from: number; readonly to: number } | null;
}

export interface Overview {
  readonly years: readonly OverviewYear[];
  /** The days read in both calendars, and how many of them differ. */
  readonly days: number;
  readonly differing: number;
}

const kindOf = (day: SharedDay | undefined): DayKind => {
  if (day === undefined) return "";
  return day.differs ? "differs" : "same";
};

/**
 * Reads every day of the range on both sides, giving the page a turn between slices. `null` once
 * `signal` aborts; nothing is read after that.
 */
export async function overviewOf(
  lib: IndiaNepalLib,
  slicer: { turn(): Promise<void> },
  signal: AbortSignal,
  known = new Map<string, DayPair>(),
): Promise<Overview | null> {
  const years: OverviewYear[] = [];
  let read = 0;
  let differing = 0;
  for (const year of INDIA_NEPAL_YEARS) {
    const { dates, monthStarts } = isoDayWindow(
      lib.days,
      isoDateOfYear(Number(year), "01-01"),
      isoDateOfYear(Number(year), "12-31"),
    );
    const found = new Map<string, SharedDay>();
    for (const iso of dates) {
      await slicer.turn();
      if (signal.aborted) return null;
      const day = sharedDay(lib, iso, pairOf(lib, iso, known));
      if (day !== null) found.set(iso, day);
    }
    const days = [...found.values()].filter((day) => day.differs);
    const predictions = [...found.values()].filter((day) => day.prediction);
    read += found.size;
    differing += days.length;
    years.push({
      year,
      dates,
      monthStarts,
      runs: keyedRuns(
        dates,
        (iso) => kindOf(found.get(iso)),
        () => "",
      ),
      differing: days,
      predicted:
        predictions.length === 0
          ? null
          : {
              from: dates.indexOf(predictions[0]!.iso),
              to: dates.indexOf(predictions.at(-1)!.iso),
            },
    });
  }
  return { years, days: read, differing };
}

// ---------------------------------------------------------------------------
// The page's tool
// ---------------------------------------------------------------------------

/** What the page's WebMCP tool returns: the day in both calendars, and the month's differing days. */
export function indiaNepalResult(facts: DayFacts, month: MonthFacts | null) {
  const { calls } = facts;
  if (facts.kind === "refused") return { kind: facts.kind, calls };
  if (facts.kind === "outside") {
    return {
      kind: facts.kind,
      range: NEPAL_SAMBAT_RANGE,
      india: facts.india,
      nepal: null,
      calls,
    };
  }
  const { india, nepal, differs, prediction } = facts;
  return {
    kind: facts.kind,
    india,
    nepal,
    differs,
    prediction: prediction ? "Nepal's day is a prediction." : null,
    ...(nepal.daysInYear === null ? { reason: NO_YEAR_LENGTH } : {}),
    differingDays: (month?.days ?? [])
      .filter((day) => day.differs)
      .map(({ iso, india: i, nepal: n }) => ({
        date: iso,
        india: { half: i.half, day: i.day },
        nepal: { half: n.half, day: n.day },
      })),
    calls,
  };
}
