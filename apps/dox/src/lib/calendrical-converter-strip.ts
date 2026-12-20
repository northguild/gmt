/**
 * The Calendrical Converter's month strip: the ISO year of the date, one lane for the ISO
 * calendar and one per calendar of the registry, each lane cut into that calendar's months.
 *
 * Pure. The year's two ends and its length come from the library (plain `subtractDate`,
 * `addDate` and `diffDate` over the parse functions' month and day), and a month is the run of
 * neighbouring days that share the library's month code (`sampleRuns`). The module holds no
 * month name, month code or month length. A day a calendar has no date for is an `empty` run:
 * the library's own "no date", drawn as such and never as a gap.
 *
 * About 366 `read` calls per calendar, once per change of date: a change of date is no drag.
 */
import { CALENDRICAL_CALENDARS, unhandledKind } from "./calendrical-calendars";
import type { CalendricalAdapter, CalendricalLib } from "./calendrical-lib";
import { sampleRuns, type Run, type RunSample } from "./sample-runs";

/** The ISO lane's row: the page that shows the reference. */
export const ISO_ROW = "iso";
export const ISO_LANE_LABEL = "ISO 8601 (Gregorian)";

const SHORT_MONTH = { month: "short" } as const;

interface StripRun extends Run {
  /** The library had no date for these days in this calendar. */
  empty: boolean;
}
export interface StripLane {
  row: string;
  label: string;
  runs: readonly StripRun[];
}
export interface MonthStrip {
  /** The number of days in the date's ISO year. */
  days: number;
  /** The index in the year of the date itself. */
  at: number;
  lanes: readonly StripLane[];
}

/** The day of the year as a position along the axis, from 0 to 1. */
export const along = (index: number, days: number): number => index / days;

/** A strip with its lanes and no runs: the date was refused, or the page is drawn before the library. */
export function emptyStrip(): readonly StripLane[] {
  return [
    { row: ISO_ROW, label: ISO_LANE_LABEL, runs: [] },
    ...CALENDRICAL_CALENDARS.map(({ id, label }) => ({
      row: id,
      label,
      runs: [],
    })),
  ];
}

/** The month code the library reads for `iso`, or `""` where it has no date. */
function monthCodeOf(adapter: CalendricalAdapter, iso: string): string {
  const reading = adapter.read(iso);
  if (reading.kind === "refused") return "";
  return reading.fields.find((f) => f.key === "monthCode")?.value ?? "";
}

/**
 * What labels a run: a calendar with a format function writes the month's short name; one
 * without writes its month code, the library's own value.
 */
function runLabel(
  adapter: CalendricalAdapter,
  iso: string,
  locale: string,
): string {
  switch (adapter.kind) {
    case "gregoryMonth":
      return adapter.format(iso, locale, SHORT_MONTH).result;
    case "fixedMonth":
      return monthCodeOf(adapter, iso);
    default:
      return unhandledKind(adapter);
  }
}

/**
 * The strip for the ISO year of `date`, or `null` when the library does not take the date or
 * the year runs past the end of its range.
 */
export function monthStrip(
  lib: CalendricalLib,
  date: string,
  locale: string,
): MonthStrip | null {
  const { plain } = lib;
  const month = plain.parseMonthFromDate(date);
  const day = plain.parseDayFromDate(date);
  if (month === "" || day === "") return null;
  const start = plain.subtractDate(date, {
    months: Number(month) - 1,
    days: Number(day) - 1,
  });
  const next = start === "" ? "" : plain.addDate(start, { years: 1 });
  if (start === "" || next === "") return null;
  const days = plain.diffDate(start, next, "days");
  const at = plain.diffDate(start, date, "days");
  if (typeof days !== "number" || typeof at !== "number") return null;

  const dates = Array.from({ length: days }, (_, i) =>
    plain.addDate(start, { days: i }),
  );

  /** One lane: the key of each day, and the text of the first day of each run. */
  const laneRuns = (
    keyOf: (iso: string) => string,
    textOf: (iso: string) => string,
  ): StripRun[] => {
    let last: string | null = null;
    const samples: RunSample[] = dates.map((iso, i) => {
      const key = keyOf(iso);
      const text = key === last ? "" : textOf(iso);
      last = key;
      return { at: i, key, text };
    });
    return sampleRuns(samples).map((run) => ({
      ...run,
      empty: run.key === "",
    }));
  };

  const lanes: StripLane[] = [
    {
      row: ISO_ROW,
      label: ISO_LANE_LABEL,
      runs: laneRuns(
        (iso) => plain.parseMonthFromDate(iso),
        (iso) => plain.formatDate(iso, locale, SHORT_MONTH),
      ),
    },
    ...CALENDRICAL_CALENDARS.map(({ id, label }) => {
      const adapter = lib.adapters[id];
      return {
        row: id,
        label,
        runs: laneRuns(
          (iso) => monthCodeOf(adapter, iso),
          (iso) => runLabel(adapter, iso, locale),
        ),
      };
    }),
  ];
  return { days, at, lanes };
}
