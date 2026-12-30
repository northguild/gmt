/**
 * When Each Solar Month Begins' lanes: each calendar over the chosen month and over the ISO year,
 * with the marks and keys both use. Kit builders only; no library call.
 */
import { html, type SafeHtml } from "~/widgets/builders";
import type { LaneValue } from "~/widgets/builders/timeline";
import { isoMonthAxis } from "~/widgets/families/calendrical/iso-month-axis";
import {
  tickedAxis,
  type LaneMark,
  type LaneSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { along, monthLane } from "~/widgets/families/calendrical/month-lane";
import { NO_CALENDAR_DATE, NO_CALENDAR_DATE_LABEL } from "./calendrical-text";
import type { KeyedRun } from "./sample-runs";
import {
  SOLAR_CALENDARS,
  type SolarCalendar,
  type SolarLane,
  type SolarMonths,
} from "./when-each-solar-month-begins";

/** The word said of a predicted stretch or day. */
export const PREDICTION = "prediction";

export const monthText = (calendar: SolarCalendar, code: string): string =>
  calendar.months.textOf(code);

// ---------------------------------------------------------------------------
// The lanes of the chosen month
// ---------------------------------------------------------------------------

/** The month that ends is filled, the month that begins hatched, a predicted stretch open. */
const OLD_MARK = { series: 1, pattern: "solid" } as const;
const NEW_MARK = { series: 3, pattern: "hatch" } as const;
const PREDICTED_MARK = { series: 3, pattern: "outline" } as const;
const NO_DATE_MARK = { series: 2, pattern: "dotted" } as const;
const FIRST_DAY_MARK = { series: 2, shape: "disc" } as const;

/** The lane's short name where it draws a predicted stretch, so the word always fits beside it. */
const PREDICTED_LANE = `Nepal, ${PREDICTION}`;

/** A run's key is its year and month code, with the word where the stretch is predicted. */
function runOf(calendar: SolarCalendar, run: KeyedRun) {
  const [year, code, predicted] = run.key.split(" ");
  const name = run.empty ? "" : calendar.months.nameOf(code!);
  return {
    year,
    predicted: predicted !== undefined,
    text: name,
  };
}

export function monthLaneOf(
  facts: SolarMonths,
  lane: SolarLane,
  marked: boolean,
): LaneSpec {
  const { calendar, start } = lane;
  const days = facts.month.length;
  const chosen = marked ? facts.month.indexOf(facts.date) : -1;
  const startsAt = new Set(lane.starts.map((s) => facts.month.indexOf(s.iso)));
  const runs = lane.runs.map((run) => ({
    ...run,
    ...runOf(calendar, run),
  }));
  const spec = monthLane({
    row: calendar.id,
    label: runs.some((run) => run.predicted) ? PREDICTED_LANE : calendar.label,
    runs,
    days,
    at: chosen < 0 ? null : chosen,
    atLabel: `The chosen day, ${facts.date}`,
    dayName: (offset) => facts.month[offset]!,
    markOf: (run, _, name) => ({
      label: run.empty
        ? name
        : `${run.year}, ${name}${run.predicted ? `, ${PREDICTION}` : ""}`,
      ...(run.empty
        ? NO_DATE_MARK
        : run.predicted
          ? PREDICTED_MARK
          : startsAt.has(run.from)
            ? NEW_MARK
            : OLD_MARK),
    }),
    under: true,
  });
  const noDate = runs
    .filter((run) => run.empty)
    .map((run) => ({
      text: NO_CALENDAR_DATE,
      at: along((run.from + run.to + 1) / 2, days),
    }));
  if (start === null) return { ...spec, values: [...spec.values, ...noDate] };
  const offset = facts.month.indexOf(start.iso);
  const at = along(offset, days);
  // Day 1 sits on the edge of the bar, above the chosen day's row, so neither covers the other.
  const first: LaneMark = {
    label: `Day 1 of ${monthText(calendar, start.monthCode)} ${start.year} is ${start.iso}`,
    at,
    ...FIRST_DAY_MARK,
  };
  // The ISO day is written on the side of the start away from the chosen day.
  const side: Pick<LaneValue, "from" | "to"> =
    chosen >= offset ? { to: true } : { from: true };
  return {
    ...spec,
    marks: [...spec.marks, first],
    values: [
      ...spec.values,
      ...noDate,
      { text: start.isoDay, at, under: true, ...side },
    ],
  };
}

/** The scale of the month: its first day and every seventh after it. */
export function monthAxis(
  facts: SolarMonths,
  labelOf: (iso: string) => string,
): SafeHtml {
  return tickedAxis(
    facts.month.flatMap((iso, i) =>
      i % 7 === 0
        ? [{ at: along(i, facts.month.length), label: labelOf(iso) }]
        : [],
    ),
  );
}

// ---------------------------------------------------------------------------
// The year strip
// ---------------------------------------------------------------------------

function yearLaneOf(
  calendar: SolarCalendar,
  facts: SolarMonths | null,
  lane: SolarLane | null,
): LaneSpec {
  const days = facts?.year.length ?? 1;
  const places = (lane?.starts ?? []).map((start) => ({
    start,
    at: along(facts!.year.indexOf(start.iso) + 0.5, days),
  }));
  const marks: LaneMark[] = places.flatMap(({ start, at }) => {
    const disc: LaneMark = {
      label: `${monthText(calendar, start.monthCode)} ${start.year} starts ${start.iso}${start.prediction ? `, ${PREDICTION}` : ""}`,
      at,
      shape: "disc",
      ...(start.prediction ? PREDICTED_MARK : FIRST_DAY_MARK),
    };
    return start === lane?.start
      ? [disc, { label: "The chosen month", at, shape: "frame", series: 1 }]
      : [disc];
  });
  return {
    row: calendar.id,
    label: calendar.label,
    under: true,
    marks,
    values: places.map(({ start, at }) => ({
      text: start.isoDay,
      at,
      under: true as const,
    })),
  };
}

/** The same five calendars over the ISO year, with a disc where each month starts. */
export function yearContent(
  facts: SolarMonths | null,
  labelOf: (iso: string) => string,
): { lanes: readonly LaneSpec[]; axis: SafeHtml } {
  return {
    lanes: SOLAR_CALENDARS.map((calendar, i) =>
      yearLaneOf(calendar, facts, facts?.lanes[i] ?? null),
    ),
    axis:
      facts === null
        ? html``
        : isoMonthAxis(
            { dates: facts.year, monthStarts: facts.monthStarts },
            labelOf,
          ),
  };
}

/** The key under the lanes of the month. */
export const MONTH_KEY = [
  { ...OLD_MARK, words: "The month that ends" },
  { ...NEW_MARK, words: "The month that begins" },
  { ...FIRST_DAY_MARK, words: "Day 1, with its ISO day beside it" },
  { series: 1, ringed: true, words: "The chosen day" },
  { ...PREDICTED_MARK, words: "Prediction" },
  { ...NO_DATE_MARK, words: NO_CALENDAR_DATE_LABEL },
] as const;

/** The key under the year strip. */
export const YEAR_KEY = [
  { ...FIRST_DAY_MARK, words: "Day 1 of a month, with its ISO day under it" },
  { series: 1, shape: "frame", words: "The chosen month" },
  { ...PREDICTED_MARK, shape: "disc", words: "Predicted start" },
] as const;
