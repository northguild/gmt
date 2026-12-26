/**
 * One Festival, Three Dates' facts: what the reader asked for, the dates that month and day have
 * in one ISO year under all three calendars, and the sentence on them. No DOM.
 *
 * Every date is a library call (`zoroastrian-reader.ts`). No calendar is preferred.
 */
import {
  CALENDAR_NAMES,
  FESTIVALS,
  monthText,
  projectionLine,
} from "~/data/zoroastrian-calendar";
import {
  CUSTOM_PRESET_ID,
  FESTIVAL_PRESETS,
} from "~/data/one-festival-three-dates-presets";
import { printCalls } from "./calendrical-text";
import { literal } from "./literal";
import { INTEGER, yearNumber } from "./year-input";
import type { ZoroastrianLib } from "./zoroastrian-lib";
import { datesInIsoYear, VARIANTS } from "./zoroastrian-reader";

/** The festival id of a day the reader gives by month and number. */
export const OTHER_DAY = "other";

/** The ISO years the chart draws; a typed year outside them is still answered. */
export const CHART_YEARS = { from: 1800, to: 2200 } as const;

export interface FestivalArgs {
  festival?: string;
  /** A month code, `M01` to `M13`. */
  month?: string;
  day?: string | number;
  year?: string | number;
  preset?: string;
}

export interface FestivalState {
  festival: string;
  monthCode: string;
  /** As typed. */
  day: string;
  /** As typed. */
  year: string;
}

export const isSeeded = (args: FestivalArgs): boolean =>
  Object.values(args).some((value) => value !== undefined);

const festivalOf = (id: string) => FESTIVALS.find((f) => f.id === id);

/** The state a preset sets; `undefined` for an id the list does not hold. */
export function presetState(id: string | undefined): FestivalState | undefined {
  const preset = FESTIVAL_PRESETS.find((p) => p.id === id);
  if (preset === undefined) return undefined;
  const festival = festivalOf(preset.festival);
  return {
    festival: preset.festival,
    monthCode: festival?.monthCode ?? preset.monthCode!,
    day: festival === undefined ? preset.day! : String(festival.day),
    year: preset.year,
  };
}

/** The preset whose values the state holds, or the custom entry. */
export function matchPreset(state: FestivalState): string {
  const same = FESTIVAL_PRESETS.find((preset) => {
    const held = presetState(preset.id)!;
    return (
      held.festival === state.festival &&
      held.monthCode === state.monthCode &&
      held.day === state.day &&
      held.year === state.year
    );
  });
  return same?.id ?? CUSTOM_PRESET_ID;
}

/** Text is kept as given, so what the library refuses reopens as it was. */
export function readArgs(args: FestivalArgs): FestivalState {
  const base = presetState(args.preset) ?? presetState(FESTIVAL_PRESETS[0].id)!;
  const byDay = args.month !== undefined || args.day !== undefined;
  const asked = args.festival ?? (byDay ? OTHER_DAY : base.festival);
  const festival = festivalOf(asked);
  const year = args.year === undefined ? base.year : String(args.year);
  if (festival !== undefined) {
    return {
      festival: festival.id,
      monthCode: festival.monthCode,
      day: String(festival.day),
      year,
    };
  }
  return {
    festival: OTHER_DAY,
    monthCode: args.month ?? base.monthCode,
    day: args.day === undefined ? base.day : String(args.day),
    year,
  };
}

export const permalinkOf = ({
  festival,
  monthCode,
  day,
  year,
}: FestivalState): Record<string, string> =>
  festival === OTHER_DAY
    ? { festival, month: monthCode, day, year }
    : { festival, year };

/** The day's name: the festival's, or the month with the day's number. */
export const dayName = (state: FestivalState): string =>
  festivalOf(state.festival)?.name ??
  `${monthText(state.monthCode)}, day ${state.day}`;

interface FestivalRow {
  variant: (typeof VARIANTS)[number];
  /** The ISO dates in the year: none, one or two. */
  dates: readonly string[];
  /** The weekday of the first date; `""` with none. */
  weekday: string;
}

export const EMPTY_YEAR_LINE = "Give a year.";
export const EMPTY_DAY_LINE = "Give a month and a day.";
export const ONLY_LINE = (name: string): string => `Only ${name} has this day.`;
export const TWICE_LINE = (name: string, year: number): string =>
  `${name} has this day twice in ${year}: 1 January and 31 December.`;
export const NOWHERE_LINE = (year: number): string =>
  `No calendar has this day in ${year}.`;
export const APART_LINE = (days: number): string =>
  `From the first to the last: ${days} days.`;

export interface FestivalFacts {
  state: FestivalState;
  /**
   * `empty` with a field to fill, `refused` for text the library cannot read as a year or a day,
   * else `read`.
   */
  kind: "empty" | "refused" | "read";
  /** The ISO year, when the typed text is a whole number. */
  year: number | null;
  /** One per calendar, in order; none unless read. */
  rows: readonly FestivalRow[];
  /** The sentence under the plates. */
  line: string;
  /** The sentence on projected dates, or `""`. */
  projection: string;
  /** The calls made, one printed line each. */
  calls: string;
}

export function festivalFacts(
  lib: ZoroastrianLib,
  state: FestivalState,
): FestivalFacts {
  const typedYear = yearNumber(state.year);
  const year = Number.isInteger(typedYear) ? typedYear : null;
  const none = (kind: "empty" | "refused", line = ""): FestivalFacts => ({
    state,
    kind,
    year,
    rows: [],
    line,
    projection: "",
    calls: "",
  });
  if (state.year.trim() === "") return none("empty", EMPTY_YEAR_LINE);
  if (state.day.trim() === "") return none("empty", EMPTY_DAY_LINE);
  if (year === null || !INTEGER.test(state.day.trim())) return none("refused");

  const answers = datesInIsoYear(lib, {
    year,
    monthCode: state.monthCode,
    day: Number(state.day),
  });
  const calls = answers.flatMap((answer) => [...answer.calls]);
  if (answers.every((answer) => answer.calls[0]!.result === null)) {
    return { ...none("refused"), calls: printCalls(calls) };
  }

  const rows = answers.map(({ variant, dates }): FestivalRow => {
    const first = dates[0];
    if (first === undefined) return { variant, dates, weekday: "" };
    const options = { weekday: "long" } as const;
    const weekday = lib.calendar.formatDate(first, "en", options);
    calls.push({
      call: `formatDate(${literal(first)}, "en", ${literal(options)})`,
      result: weekday,
    });
    return { variant, dates, weekday };
  });

  const nameOf = (row: FestivalRow) => CALENDAR_NAMES[row.variant];
  const holding = rows.filter((row) => row.dates.length > 0);
  const twice = rows.find((row) => row.dates.length > 1);
  let line: string;
  if (twice !== undefined) line = TWICE_LINE(nameOf(twice), year);
  else if (holding.length === 0) line = NOWHERE_LINE(year);
  else if (holding.length === 1) line = ONLY_LINE(nameOf(holding[0]!));
  else {
    const dates = holding.map((row) => row.dates[0]!).sort();
    const first = dates[0]!;
    const last = dates.at(-1)!;
    const days = lib.calendar.diffDate(first, last, "days") as number;
    calls.push({
      call: `diffDate(${literal(first)}, ${literal(last)}, "days")`,
      result: days,
    });
    line = APART_LINE(days);
  }

  return {
    state,
    kind: "read",
    year,
    rows,
    line,
    projection: projectionLine(year),
    calls: printCalls(calls),
  };
}

/** How many ISO years a table page shows, from the reader's. */
export const TABLE_YEARS = 8;

export interface TableRow {
  year: number;
  /** `"15 Aug"`, both of two joined, or `null` where the calendar has no date. */
  date: string | null;
  weekday: string | null;
}

/** Eight ISO years from the reader's, one list per calendar in order. None unless read. */
export function tableRows(
  lib: ZoroastrianLib,
  { kind, year, state }: FestivalFacts,
): readonly (readonly TableRow[])[] {
  if (kind !== "read" || year === null) return [];
  const years = Array.from({ length: TABLE_YEARS }, (_, i) => year + i);
  const answers = years.map((each) =>
    datesInIsoYear(lib, {
      year: each,
      monthCode: state.monthCode,
      day: Number(state.day),
    }),
  );
  const text = (
    dates: readonly string[],
    options: Intl.DateTimeFormatOptions,
  ): string | null =>
    dates.length === 0
      ? null
      : dates
          .map((iso) => lib.calendar.formatDate(iso, "en-GB", options))
          .join(", ");
  return VARIANTS.map((_, v) =>
    years.map((each, i): TableRow => {
      const { dates } = answers[i]![v]!;
      return {
        year: each,
        date: text(dates, { day: "numeric", month: "short" }),
        weekday: text(dates, { weekday: "short" }),
      };
    }),
  );
}
