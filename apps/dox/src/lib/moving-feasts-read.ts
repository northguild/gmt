/**
 * Moving Feasts: what the page reads from the library. The two Easter Sundays, the dates counted
 * from them, the months a grid can draw, the ordinal weekdays, the printed calls and the hand-off
 * to the Builder.
 *
 * No DOM. Every date on screen comes from the library (`easterSunday`, `holidayDates`,
 * `nthWeekdayOfMonth`, `diffDate`, `areDatesEqual`); anything that reads it takes a `FeastsLib`
 * as its first argument.
 */
import { Temporal } from "@northguild/gmt";
import type {
  EasterComputus,
  HolidayRule,
  WeekdayOrdinal,
} from "@northguild/gmt";
import type { FeastsLib } from "./feasts-lib";
import { MAX_RULES, formatRuleLines } from "./holiday-codec";
import { YEAR_MAX, YEAR_MIN } from "./holiday-rule-builder";
import type { CellMark, SeriesNumber } from "./holiday-widgets";
import { literal } from "./literal";
import {
  FEAST_OFFSETS,
  GRID_FROM,
  GRID_TO,
  seriesOf,
  YEAR_LOWEST,
  yearMonthOf,
  type ComputusChoice,
  type FeastsState,
} from "./moving-feasts-state";
import {
  APART_SIDES,
  HINT_NO_OFFSET,
  HINT_NO_YEAR,
  HINT_TOO_MANY,
  HINT_YEAR,
  nthReason,
  offsetText,
  plural,
} from "./moving-feasts-words";
import { encodeWidgetPermalink } from "./widget-permalink";
import { INTEGER } from "./year-input";

/** The pick series of a date: the Gregorian series, the Julian series, or both
 *  (the crosshatch carries both patterns). */
const SERIES: Record<EasterComputus, SeriesNumber> = { gregory: 1, julian: 2 };
const BOTH_SERIES: SeriesNumber = 3;

/** The ten ordinals a weekday can have in a month. */
const ORDINAL_NUMBERS: readonly WeekdayOrdinal[] = [
  1, 2, 3, 4, 5, -1, -2, -3, -4, -5,
];

// ---------------------------------------------------------------------------
// Section 1: Easter
// ---------------------------------------------------------------------------

interface EasterPlates {
  gregorian: string | null;
  julian: string | null;
  /** "35 days" or "same day"; `null` when either Easter is missing. */
  apart: string | null;
  /** Which side the Julian date falls on, in words; "" when same or missing. */
  side: string;
}

/** The two Easter Sundays and the distance between them, all from the library.
 *  `""` from the library becomes `null`: NO SIGNAL. */
export function easterPlates(lib: FeastsLib, year: number): EasterPlates {
  const g = lib.easterSunday(year, "gregory");
  const j = lib.easterSunday(year, "julian");
  const gregorian = g === "" ? null : g;
  const julian = j === "" ? null : j;
  if (gregorian === null || julian === null) {
    return { gregorian, julian, apart: null, side: "" };
  }
  if (lib.areDatesEqual(gregorian, julian)) {
    return { gregorian, julian, apart: "same day", side: "" };
  }
  const days = lib.diffDate(gregorian, julian, "days");
  const count = Math.abs(days);
  return {
    gregorian,
    julian,
    apart: `${count} ${plural(count, "day")}`,
    side: days > 0 ? APART_SIDES[0] : APART_SIDES[1],
  };
}

function offsetLabel(offset: number): string {
  return FEAST_OFFSETS.find((o) => o.offset === offset)?.label ?? "";
}

/** An Easter rule as the library takes it, which the Builder's link stores as it is. */
type EasterRule = Extract<HolidayRule, { kind: "easterRelative" }>;

/** The rule one toggled offset makes under one computus. */
function feastRule(offset: number, computus: EasterComputus): EasterRule {
  const label = offsetLabel(offset);
  return {
    name: computus === "julian" ? `Julian ${label}` : label,
    kind: "easterRelative",
    offsetDays: offset,
    computus,
  };
}

interface FeastMarks {
  marks: Record<string, CellMark>;
  /** Every returned date, in call order. */
  dates: string[];
  /** The `holidayDates` calls, with their results, as source. */
  calls: string[];
}

/** The marks by date, and the computi that landed on each. */
interface Marked {
  marks: Record<string, CellMark>;
  hit: Map<string, Set<EasterComputus>>;
}

/** Puts one series' offset on a date: its chip, its words and its computus. */
function markDate(
  { marks, hit }: Marked,
  date: string,
  computus: EasterComputus,
  offset: number,
): void {
  const series = computus === "julian" ? "Julian" : "Gregorian";
  const mark = (marks[date] ??= { chips: [], words: [] });
  (mark.chips as string[]).push(`${series[0]}${offsetText(offset)}`);
  (mark.words as string[]).push(`${series} ${offsetLabel(offset)}`);
  const set = hit.get(date) ?? new Set<EasterComputus>();
  set.add(computus);
  hit.set(date, set);
}

/**
 * One `holidayDates` call per toggled offset and series. A date a Gregorian
 * offset and a Julian offset both land on carries the crosshatch (series 3) and
 * both words; a chip names each as `G−2` or `J+1`.
 */
export function feastMarks(
  lib: FeastsLib,
  year: number,
  offsets: readonly number[],
  choice: ComputusChoice,
): FeastMarks {
  const marked: Marked = { marks: {}, hit: new Map() };
  const dates: string[] = [];
  const calls: string[] = [];
  for (const computus of seriesOf(choice)) {
    for (const offset of offsets) {
      const rule = feastRule(offset, computus);
      const found = lib.holidayDates(rule, year);
      calls.push(
        `holidayDates(${literal(rule)}, ${year}); // ${literal(found)}`,
      );
      for (const date of found) {
        dates.push(date);
        markDate(marked, date, computus, offset);
      }
    }
  }
  const { marks, hit } = marked;
  for (const [date, set] of hit) {
    marks[date]!.pick =
      set.size > 1 ? BOTH_SERIES : SERIES[[...set][0] as EasterComputus];
  }
  return { marks, dates, calls };
}

/**
 * The months the grid draws: February to June, widened to the months the
 * returned dates of this year span. A date in another year is not drawn, and
 * is counted in `outside` so the page can say so.
 */
export function gridMonths(
  dates: readonly string[],
  year: number,
): { from: number; to: number; outside: number } {
  let from = GRID_FROM;
  let to = GRID_TO;
  let outside = 0;
  for (const date of dates) {
    const at = yearMonthOf(date);
    if (at === null || at.year !== year) {
      outside += 1;
      continue;
    }
    from = Math.min(from, at.month);
    to = Math.max(to, at.month);
  }
  return { from, to, outside };
}

function monthDrawable(year: number, month: number): boolean {
  try {
    const first = Temporal.PlainDate.from({ year, month, day: 1 });
    first.with({ day: first.daysInMonth });
    return true;
  } catch {
    return false;
  }
}

/**
 * The months of `months` the grid can draw whole. Next to either end of
 * Temporal's range a month is cut off (April of -271821, September of 275760),
 * and a grid needs every day of a month it draws.
 */
export function drawableMonths(
  year: number,
  months: { from: number; to: number },
): { from: number; to: number } | null {
  let { from, to } = months;
  while (from <= to && !monthDrawable(year, from)) from += 1;
  while (to >= from && !monthDrawable(year, to)) to -= 1;
  return from <= to ? { from, to } : null;
}

/** The dates among `dates` that fall in `year` but in a month not drawn. */
export function undrawnCount(
  dates: readonly string[],
  year: number,
  drawn: { from: number; to: number } | null,
): number {
  let count = 0;
  for (const date of dates) {
    const at = yearMonthOf(date);
    if (at === null || at.year !== year) continue;
    if (drawn === null || at.month < drawn.from || at.month > drawn.to) {
      count += 1;
    }
  }
  return count;
}

// ---------------------------------------------------------------------------
// Section 2: ordinal weekdays
// ---------------------------------------------------------------------------

interface NthModel {
  /** The picked ordinal's date; `""` when the library has none. */
  date: string;
  /** Every occurrence of the weekday, ascending, with its ordinals. */
  occurrences: { date: string; ordinals: string[] }[];
  marks: Record<string, CellMark>;
  /** Why there is no date, in words from the inputs; "" when there is one. */
  reason: string;
  calls: string[];
}

function weekdayOrdinal(ordinal: string): WeekdayOrdinal {
  return (ordinal === "last" ? "last" : Number(ordinal)) as WeekdayOrdinal;
}

/**
 * The picked date, and the ten calls that label every occurrence of the
 * weekday. A `""` from the library is the verdict; the words around it come
 * from the inputs and the count of occurrences those ten calls found.
 */
export function nthModel(
  lib: FeastsLib,
  year: number,
  month: number,
  weekday: number,
  ordinal: string,
): NthModel {
  const date = lib.nthWeekdayOfMonth(
    year,
    month,
    weekday,
    weekdayOrdinal(ordinal),
  );
  const byDate = new Map<string, string[]>();
  const calls: string[] = [
    `nthWeekdayOfMonth(${year}, ${month}, ${weekday}, ${literal(weekdayOrdinal(ordinal))}); // ${literal(date)}`,
  ];
  for (const n of ORDINAL_NUMBERS) {
    const found = lib.nthWeekdayOfMonth(year, month, weekday, n);
    if (found === "") continue;
    byDate.set(found, [...(byDate.get(found) ?? []), String(n)]);
  }
  const occurrences = [...byDate]
    .map(([d, ordinals]) => ({ date: d, ordinals }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const marks: Record<string, CellMark> = {};
  for (const occurrence of occurrences) {
    marks[occurrence.date] = {
      chips: occurrence.ordinals,
      words: [`ordinals ${occurrence.ordinals.join(", ")}`],
      ...(occurrence.date === date ? { pick: 1 as SeriesNumber } : {}),
    };
  }
  let reason = "";
  if (date === "") {
    reason = nthReason(ordinal, weekday, occurrences.length);
  }
  return { date, occurrences, marks, reason, calls };
}

// ---------------------------------------------------------------------------
// The hand-off to the Builder
// ---------------------------------------------------------------------------

const FEASTS_ZONE = "UTC";
const FEASTS_WEEKEND = "6,7";

/** The rules the toggles make: the Gregorian series, then the Julian one. */
export function builderRules(state: FeastsState): EasterRule[] {
  return seriesOf(state.computus).flatMap((computus) =>
    state.offsets.map((offset) => feastRule(offset, computus)),
  );
}

/**
 * "Build a calendar from these": the Builder, seeded with one
 * `easterRelative` rule per toggled offset under the selected computus, the
 * year, a Saturday and Sunday weekend and `UTC`. `hint` says why there is no
 * link.
 */
export function builderHandoff(
  state: FeastsState,
  yearIsPlaced: boolean,
): { href: string | null; hint: string } {
  const year = INTEGER.test(state.year.trim())
    ? Number(state.year.trim())
    : NaN;
  if (!yearIsPlaced) return { href: null, hint: HINT_NO_YEAR };
  if (state.offsets.length === 0) return { href: null, hint: HINT_NO_OFFSET };
  if (!(year >= YEAR_MIN && year <= YEAR_MAX)) {
    return { href: null, hint: HINT_YEAR };
  }
  const rules = builderRules(state);
  if (rules.length > MAX_RULES) return { href: null, hint: HINT_TOO_MANY };
  return {
    href: encodeWidgetPermalink("holidays", {
      rules: formatRuleLines(rules),
      year: String(year),
      weekend: FEASTS_WEEKEND,
      zone: FEASTS_ZONE,
    }),
    hint: "",
  };
}

/**
 * The printed calls at their widest: the same lines the mount prints, built by
 * the same functions over a library that answers every call with the widest
 * date, the widest year and a signed day count. It is the frame's hidden twin,
 * so the frame holds one height whatever year the reader drags to.
 */
export function callsSizerText(i: {
  offsets: readonly number[];
  computus: ComputusChoice;
  month: number;
  weekday: number;
  ordinal: string;
}): string {
  const widest = "+275760-09-13";
  const wide = {
    nthWeekdayOfMonth: () => widest,
    easterSunday: () => widest,
    holidayDates: () => [widest],
    areDatesEqual: () => false,
    diffDate: () => -35,
  } as unknown as FeastsLib;
  return [
    ...easterCalls(wide, YEAR_LOWEST),
    ...feastMarks(wide, YEAR_LOWEST, i.offsets, i.computus).calls,
    ...nthModel(wide, YEAR_LOWEST, i.month, i.weekday, i.ordinal).calls,
  ].join("\n");
}

/** The Easter calls, as source, with the library's results. */
export function easterCalls(lib: FeastsLib, year: number): string[] {
  const g = lib.easterSunday(year, "gregory");
  const j = lib.easterSunday(year, "julian");
  const lines = [
    `easterSunday(${year}, "gregory"); // ${literal(g)}`,
    `easterSunday(${year}, "julian"); // ${literal(j)}`,
  ];
  if (g !== "" && j !== "") {
    lines.push(
      `areDatesEqual(${literal(g)}, ${literal(j)}); // ${literal(lib.areDatesEqual(g, j))}`,
      `diffDate(${literal(g)}, ${literal(j)}, "days"); // ${lib.diffDate(g, j, "days")}`,
    );
  }
  return lines;
}
