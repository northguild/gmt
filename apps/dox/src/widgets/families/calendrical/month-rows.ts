/**
 * monthRows: one lane for each month, with the days as columns counted from the earliest start in
 * that row. A one-day difference cannot be seen on a year's axis. Gives `lanesPager` or
 * `laneChart` its axis and lanes.
 *
 * Each distinct start is one mark a day wide, solid where it is the earliest and hatched where it
 * is later. The letters of the sources that start there are written below the mark, never on it.
 */
import { chartKey } from "../../builders/chart-key";
import { html, type SafeHtml } from "../../builders/html";
import { tick } from "../../builders/timeline";
import type { LaneSpec } from "./lanes-pager";
import type { DayGroup, SourceDay } from "./month-day-groups";
import { NO_DATE, SIGNAL_WORD } from "~/lib/calendrical-text";

interface MonthStartPoint {
  /** The ISO date of the month's first day. */
  iso: string;
  /** Its days after the earliest start of the row, 0 or more. */
  at: number;
  /** The letters of the sources that start there. */
  letters: string;
}

export interface MonthRow {
  row: string;
  label: string;
  starts: readonly MonthStartPoint[];
  /** Written after the row's label in place of what the starts say. */
  note?: string;
}

const daysLater = (at: number): string =>
  `${at} ${at === 1 ? "day" : "days"} later`;

/** One entry for each distinct date, earliest first. */
function byDate(starts: readonly MonthStartPoint[]) {
  const dates = new Map<string, { at: number; letters: string[] }>();
  for (const { iso, at, letters } of starts.toSorted((a, b) => a.at - b.at)) {
    const date = dates.get(iso) ?? { at, letters: [] };
    date.letters.push(letters);
    dates.set(iso, date);
  }
  return [...dates].map(([iso, date]) => ({ iso, ...date }));
}

/** The columns of a lane unless a tool needs more: the earliest start and three days after. */
export const MONTH_ROW_DAYS = 4;

/** The key of a `monthRows` chart: what each letter stands for, then the two kinds of mark. */
export const monthRowsKey = (
  sources: readonly { letter: string; label: string }[],
): SafeHtml =>
  chartKey([
    ...sources.map(({ letter, label }) => ({ words: `${letter}: ${label}` })),
    { series: 1, words: "Earliest start" },
    { series: 2, pattern: "hatch", words: "Later start" },
  ]);

function rowLane(
  { row, label, starts, note }: MonthRow,
  days: number,
): LaneSpec {
  const dates = byDate(starts);
  /* A start past the last column is drawn in it and says so. */
  const column = (at: number) => Math.min(at, days - 1);
  const later = (at: number) =>
    at >= days ? `${days} or more days later` : daysLater(at);
  const widest = dates.at(-1);
  const words =
    note ??
    (widest === undefined
      ? NO_DATE
      : dates.length === 1
        ? "all agree"
        : later(widest.at));
  return {
    row,
    label: `${label}, ${words}`,
    under: true,
    marks: dates.map(({ iso, at, letters }) => {
      const after = at > 0 ? `, ${later(at)}` : "";
      /* A row with a note of its own says what its starts say, so no mark claims agreement. */
      const agreed =
        dates.length === 1 && note === undefined ? ", all agree" : "";
      return {
        at: column(at) / days,
        span: 1 / days,
        label: `${iso}: ${letters.join(", ")}${after}${agreed}`,
        ...(at > 0
          ? { series: 2 as const, pattern: "hatch" as const }
          : { series: 1 as const }),
      };
    }),
    values: dates.map(({ at, letters }) => ({
      text: letters.join(" "),
      at: (column(at) + 0.5) / days,
      under: true,
    })),
  };
}

/** `days` is the number of columns: at least as many as the widest row needs. */
export function monthRows(o: { rows: readonly MonthRow[]; days: number }): {
  axis: SafeHtml;
  lanes: LaneSpec[];
} {
  const columns = Array.from({ length: o.days }, (_, i) => i);
  return {
    axis: html`${columns.map((i) =>
      tick({
        at: i / o.days,
        label: i === 0 ? "earliest" : `+${i} day${i === 1 ? "" : "s"}`,
      }),
    )}`,
    lanes: o.rows.map((row) => rowLane(row, o.days)),
  };
}

/** What a month's row says when no source gives it a date. */
function emptyNote(sources: readonly SourceDay[]): string {
  if (sources.length === 0) return "no source on";
  return sources.every((s) => s.status === "refused") ? SIGNAL_WORD : NO_DATE;
}

/** What a row with one date says when its sources do not all agree on it. */
function lonelyNote(
  sources: readonly SourceDay[],
  dates: number,
): string | undefined {
  if (dates !== 1) return undefined;
  if (sources.length === 1) return "one source";
  const missing = sources.filter((s) => s.start === "");
  return missing.length === 0
    ? undefined
    : `no date from ${missing.map((s) => s.letter).join(", ")}`;
}

/**
 * The row of one month from what its lettered sources gave; `undefined` while they are read.
 * `note` is written in place of what the starts say.
 */
export function monthRow(
  row: string,
  label: string,
  month:
    | { sources: readonly SourceDay[]; groups: readonly DayGroup[] }
    | undefined,
  note?: string,
): MonthRow {
  if (month === undefined) {
    return { row, label, starts: [], note: "reading" };
  }
  const { sources, groups } = month;
  const said =
    note ??
    (groups.length === 0
      ? emptyNote(sources)
      : lonelyNote(sources, groups.length));
  return {
    row,
    label,
    starts: groups.map(({ iso, at, letters }) => ({
      iso,
      at,
      letters: letters.join(" "),
    })),
    ...(said === undefined ? {} : { note: said }),
  };
}
