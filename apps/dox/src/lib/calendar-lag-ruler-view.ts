/**
 * What the Calendar Lag Ruler writes on screen, as markup: the plates for the chosen year, the
 * lanes of lag runs over the window with the cursor and the nearest step, and a page per calendar
 * with its step table. Built from the kit (`signalPlates`, `lanesPager`'s specs, `table`);
 * `calendar-lag-ruler-mount.ts` places it.
 *
 * Every number and day is the library's, read by `calendar-lag-ruler.ts` and `calendar-lag-scan.ts`.
 * A calendar with no date for a day reads "no date" (a correct answer, drawn dotted). NO SIGNAL is
 * only a year the library refused.
 */
import { table, type SafeHtml } from "~/widgets/builders";
import {
  at,
  stepsPage,
  yearAxis,
  type YearWindow,
  type LaneMark,
  type LaneSpec,
  type PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import type { SignalPlate } from "~/widgets/families/holiday/signal-plates";
import { sampleRuns } from "./sample-runs";
import {
  GREGORY_MONTH_CALENDARS,
  type GregoryMonthId,
} from "./calendrical-calendars";
import type { CalendricalLib } from "./calendrical-lib";
import {
  labelOf,
  readingKey,
  readingText,
  runText,
  stepDayText,
  yearFacts,
  type LagYearFacts,
} from "./calendar-lag-ruler";
import type { LagScan, ScanStep } from "./calendar-lag-scan";
import { WIDEST_DATE } from "./widest-date";
import { refusedSentence, NO_DATE } from "./calendrical-text";

/** Years between two ticks on the axis. */
const TICK_EVERY = 500;
const SERIES: Record<GregoryMonthId, 2 | 3> = {
  julian: 2,
  "revised-julian": 3,
};

/** What one draw needs: the window, the chosen year and what has been read. */
export interface LagView {
  window: YearWindow;
  /** The chosen year, or `null` when the typed text is no year. */
  year: number | null;
  facts: LagYearFacts | null;
  scans: Partial<Record<GregoryMonthId, LagScan>>;
}

/** The index of the step nearest `year`, or `null` when there are none. */
function nearestStep(
  steps: readonly ScanStep[],
  year: number | null,
): number | null {
  if (year === null || steps.length === 0) return null;
  let best = 0;
  steps.forEach((s, i) => {
    if (Math.abs(s.year - year) < Math.abs(steps[best]!.year - year)) best = i;
  });
  return best;
}

// ---------------------------------------------------------------------------
// Plates
// ---------------------------------------------------------------------------

/** The widest line a plate can print: two step days. */
const WIDEST_LINE = `changes on ${WIDEST_DATE} and ${WIDEST_DATE}`;

/** The texts each plate can read, asked of the library at the two ends of the window. */
export function plateGhosts(
  lib: CalendricalLib,
  w: YearWindow,
): Record<GregoryMonthId, string[]> {
  const ends = [yearFacts(lib, w.min), yearFacts(lib, w.max)];
  return Object.fromEntries(
    GREGORY_MONTH_CALENDARS.map((id) => [
      id,
      ends.flatMap((f) => {
        const row = f?.rows.find((r) => r.id === id);
        return row === undefined ? [] : [readingText(row.jan1)];
      }),
    ]),
  ) as Record<GregoryMonthId, string[]>;
}

/**
 * The plates for the chosen year; a year the library refused is NO SIGNAL. The server render has no
 * library, so it passes `null` and the plates read NO SIGNAL until `mount` draws them.
 */
export function lagPlates(
  view: LagView,
  lib: CalendricalLib | null,
  ghosts: Record<GregoryMonthId, string[]>,
): SignalPlate[] {
  return GREGORY_MONTH_CALENDARS.map((id) => {
    const row = view.facts?.rows.find((r) => r.id === id);
    const days =
      row === undefined || lib === null
        ? ""
        : row.stepsInYear.length === 0
          ? ""
          : `changes on ${row.stepsInYear.map((s) => stepDayText(lib, s.iso)).join(" and ")}`;
    return {
      caption: labelOf(id),
      value: row === undefined ? null : readingText(row.jan1),
      line: days,
      lineSamples: [WIDEST_LINE],
      series: SERIES[id],
      samples: [...ghosts[id], "same day as ISO", NO_DATE],
    };
  });
}

// ---------------------------------------------------------------------------
// Lanes
// ---------------------------------------------------------------------------

function laneOf(view: LagView, id: GregoryMonthId): LaneSpec {
  const { window: w, year } = view;
  const scan = view.scans[id];
  const series = SERIES[id];
  const label = labelOf(id);
  const runs = sampleRuns(
    (scan?.readings ?? []).map(({ year: y, reading }) => ({
      at: y,
      key: readingKey(reading),
      text: runText(reading),
    })),
  );
  const last = scan?.readings.at(-1)?.year ?? w.min;
  const marks: LaneMark[] = [];
  const values: LaneSpec["values"][number][] = [];
  runs.forEach((run, i) => {
    const end = runs[i + 1]?.from ?? Math.max(last, run.to);
    const noDate = run.key === NO_DATE;
    marks.push({
      label: `${label}, ${run.text}, from ${run.from} to ${end}`,
      at: at(w, run.from),
      span: (end - run.from) / (w.max - w.min),
      series,
      pattern: i % 2 === 0 ? "solid" : "hatch",
      ...(noDate ? { empty: true } : {}),
    });
    values.push({ text: run.text, at: at(w, (run.from + end) / 2) });
  });
  const steps = scan?.steps ?? [];
  const near = nearestStep(steps, year);
  steps.forEach((step, i) => {
    marks.push({
      label: `${label} changes to ${runText(step.after)} on ${step.iso}`,
      at: at(w, step.year),
      series,
      emphasis: i === near,
    });
  });
  if (year !== null && year >= w.min && year <= w.max) {
    marks.push({ label: `Chosen year, ${year}`, at: at(w, year), series: 1 });
  }
  return { row: id, label, marks, values };
}

export function lagLanes(view: LagView): {
  lanes: LaneSpec[];
  axis: SafeHtml;
} {
  return {
    lanes: GREGORY_MONTH_CALENDARS.map((id) => laneOf(view, id)),
    axis: yearAxis(view.window, TICK_EVERY),
  };
}

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

const COLUMNS = [
  { key: "iso", header: "ISO day", align: "start", numeric: true },
  { key: "before", header: "Lag before", align: "end", numeric: true },
  { key: "after", header: "Lag after", align: "end", numeric: true },
] as const;

/** One page per calendar: its steps in order, the one nearest the chosen year marked current. */
export function lagPages(view: LagView): PageSpec[] {
  return GREGORY_MONTH_CALENDARS.map((id) => {
    const steps = view.scans[id]?.steps ?? [];
    const near = nearestStep(steps, view.year);
    return {
      row: id,
      label: labelOf(id),
      body: stepsPage(
        table({
          caption: `${labelOf(id)}: ISO days where the lag changes`,
          columns: COLUMNS,
          rows: steps.map((s) => ({
            iso: s.iso,
            before: runText(s.before),
            after: runText(s.after),
          })),
          rowHeader: "iso",
          layout: "fixed",
          stack: true,
          ...(near === null ? {} : { currentRow: near }),
        }),
      ),
    };
  });
}

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

/** The sentence a screen reader hears for the chosen year. */
export function sentenceOf(view: LagView): string {
  const { facts } = view;
  if (facts === null) return refusedSentence("year");
  const parts = facts.rows.map((r) => {
    const steps =
      r.stepsInYear.length === 0
        ? ""
        : `, changes on ${r.stepsInYear.map((s) => s.iso).join(" and ")}`;
    return `${labelOf(r.id)} on 1 January ${facts.year}: ${readingText(r.jan1)}${steps}`;
  });
  return `${parts.join(". ")}.`;
}
