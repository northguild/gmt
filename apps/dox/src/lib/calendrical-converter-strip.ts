/**
 * The Calendrical Converter's month strip: the ISO year of the date, one lane for the ISO
 * calendar and one per calendar of the registry, each lane cut into that calendar's months.
 *
 * Pure. The year's two ends come from the library (plain `subtractDate` and `addDate` over the
 * parse functions' month and day) and its days from `isoDayWindow`, and a month is the run of
 * neighbouring days that share the library's month code (`sampleRuns`). The module holds no
 * month name, month code or month length. A day a calendar has no date for is an `empty` run:
 * the library's own "no date", drawn as such and never as a gap.
 *
 * About 366 `read` calls per calendar, so some thousands in all, once per change of date.
 */
import { CALENDRICAL_CALENDARS, unhandledKind } from "./calendrical-calendars";
import type { CalendricalAdapter, CalendricalLib } from "./calendrical-lib";
import { isoDayWindow } from "./iso-day-window";
import { monthCodeOf } from "./calendrical-calls";
import { keyedRuns, type KeyedRun } from "./sample-runs";

/** The ISO lane's row: the page that shows the reference. */
export const ISO_ROW = "iso";
export const ISO_LANE_LABEL = "ISO 8601 (Gregorian)";

const SHORT_MONTH = { month: "short" } as const;

export interface StripLane {
  row: string;
  label: string;
  runs: readonly KeyedRun[];
}
export interface MonthStrip {
  /** The number of days in the date's ISO year. */
  days: number;
  /** The index in the year of the date itself. */
  at: number;
  lanes: readonly StripLane[];
}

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
    case "solarMonth":
    case "lunisolarMonth":
    case "lunisolarFortnight":
    case "buddhistFortnight":
    case "lunisolarPrintedDay":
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
  const { dates } = isoDayWindow(
    plain,
    start,
    plain.subtractDate(next, { days: 1 }),
  );
  const days = dates.length;
  const at = plain.diffDate(start, date, "days");
  if (days === 0 || typeof at !== "number") return null;

  const lanes: StripLane[] = [
    {
      row: ISO_ROW,
      label: ISO_LANE_LABEL,
      runs: keyedRuns(
        dates,
        (iso) => plain.parseMonthFromDate(iso),
        (iso) => plain.formatDate(iso, locale, SHORT_MONTH),
      ),
    },
    ...CALENDRICAL_CALENDARS.map(({ id, label }) => {
      const adapter = lib.adapters[id];
      return {
        row: id,
        label,
        runs: keyedRuns(
          dates,
          (iso) => monthCodeOf(adapter, iso),
          (iso) => runLabel(adapter, iso, locale),
        ),
      };
    }),
  ];
  return { days, at, lanes };
}
