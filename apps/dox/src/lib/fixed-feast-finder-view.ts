/**
 * What the Fixed Feast Finder writes on screen, as markup: a plate per lane for the chosen year,
 * the lanes of runs over the scanned window with the cursor and the nearest change, and a page
 * per lane with its table and its hand-off link. Built from the kit (`signalPlates`, `lanesPager`'s
 * specs, `table`, `handoffRow`); `fixed-feast-finder-mount.ts` places it.
 *
 * Every date is the library's, read by `fixed-feast-finder.ts` and `fixed-feast-scan.ts`. A year
 * a lane has no date in reads "no date that year" (a correct answer, drawn dotted). A lane the
 * library refuses while another accepts says so in words. NO SIGNAL is only a month, day and
 * year the library refused in every lane.
 */
import { html, table, type SafeHtml } from "~/widgets/builders";
import { handoffRow } from "~/widgets/families/ledger/handoff-link";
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
import {
  FEAST_PRESETS,
  builderLink,
  chosenYear,
  feastFacts,
  inYearText,
  rulesOf,
  type FeastFacts,
  type FeastLane,
  type FeastLib,
  type FeastRow,
  type FeastState,
} from "./fixed-feast-finder";
import { ruleSource } from "./holiday-computed";
import type { FeastYear } from "./fixed-feast-scan";
import { sampleRuns, type Run } from "./sample-runs";
import { WIDEST_DATE } from "./widest-date";
import { readersYear, sliderRange } from "./year-input";
import { refusedSentence } from "./calendrical-text";

/** Years between two ticks on the axis. */
const TICK_EVERY = 25;
export const NO_DATE = "no date that year";
const REFUSED = "refused by the library";

/** What one draw needs: the typed values, what the library said for the chosen year and the scan. */
export interface FeastView {
  window: YearWindow;
  state: FeastState;
  /** `null` before the library loads: every plate reads NO SIGNAL. */
  lib: Pick<FeastLib, "plain"> | null;
  facts: FeastFacts | null;
  years: readonly FeastYear[];
}

/** The window the scan reads: `span` years each side of the chosen one. */
export function windowOf(year: number, span: number): YearWindow {
  return { min: year - span, max: year + span };
}

/** The plate series of a lane: the first lane is 1, the next 2, and every later one 3. */
const seriesOf = (index: number): 1 | 2 | 3 =>
  Math.min(index + 1, 3) as 1 | 2 | 3;

// ---------------------------------------------------------------------------
// Runs
// ---------------------------------------------------------------------------

/** One lane's years as runs: neighbouring years that read alike are one run. */
function runsOf(view: FeastView, row: FeastRow): Run[] {
  const { lib, state } = view;
  if (lib === null) return [];
  return sampleRuns(
    view.years
      .filter((y) => y.row === row)
      .map((y) => {
        const text = inYearText(lib, y.dates, state.locale);
        return { at: y.year, key: text, text };
      }),
  );
}

/** The index of the run starting nearest `year`, or `null` when there are none. */
function nearestRun(runs: readonly Run[], year: number | null): number | null {
  if (year === null || runs.length === 0) return null;
  let best = 0;
  runs.forEach((r, i) => {
    if (Math.abs(r.from - year) < Math.abs(runs[best]!.from - year)) best = i;
  });
  return best;
}

// ---------------------------------------------------------------------------
// Plates
// ---------------------------------------------------------------------------

/** The widest line a plate can print: two ISO dates. */
const WIDEST_LINE = `${WIDEST_DATE} and ${WIDEST_DATE}`;

/**
 * The plate texts that need no library and read the same in every locale. The server render
 * holds these, so the plates wired later differ from it only by the dates.
 */
export const FIXED_GHOSTS: readonly string[] = [NO_DATE, REFUSED];

/**
 * The texts each plate can read, asked of the library for every preset's month and day at the
 * window's ends and at the preset's own year, so each plate holds the widest it can show. A lane
 * that lands twice reads two dates, so its sample is the widest date written twice.
 */
export function plateGhosts(lib: FeastLib, locale: string): string[] {
  const ends = sliderRange(readersYear());
  const texts = new Set<string>(FIXED_GHOSTS);
  let widest: { iso: string; text: string } | null = null;
  for (const p of FEAST_PRESETS) {
    for (const year of [p.year, ends.min, ends.max]) {
      const facts = feastFacts(lib, {
        monthCode: p.monthCode,
        day: String(p.day),
        year: String(year),
      });
      for (const lane of facts.lanes) {
        texts.add(inYearText(lib, lane.inYear, locale));
        for (const iso of lane.inYear) {
          const text = inYearText(lib, [iso], locale);
          if (widest === null || text.length > widest.text.length) {
            widest = { iso, text };
          }
        }
      }
    }
  }
  if (widest !== null) {
    texts.add(inYearText(lib, [widest.iso, widest.iso], locale));
  }
  return [...texts];
}

const textOf = (view: FeastView, lane: FeastLane): string | null =>
  view.lib === null || view.facts?.kind !== "found"
    ? null
    : lane.valid
      ? inYearText(view.lib, lane.inYear, view.state.locale)
      : REFUSED;

/**
 * The plates for the chosen year, one per lane. A month, day and year the library refused in
 * every lane, and the server render (which has no library), read NO SIGNAL.
 */
export function feastPlates(
  view: FeastView,
  ghosts: readonly string[],
): SignalPlate[] {
  return rulesOf(view.state).map(({ row, label }, i) => {
    const lane = view.facts?.lanes.find((l) => l.row === row);
    return {
      caption: label,
      value: lane === undefined ? null : textOf(view, lane),
      line: lane === undefined ? "" : lane.inYear.join(" and "),
      lineSamples: [WIDEST_LINE],
      series: seriesOf(i),
      samples: ghosts,
    };
  });
}

// ---------------------------------------------------------------------------
// Lanes
// ---------------------------------------------------------------------------

const isTwice = (text: string): boolean => text.startsWith("twice");

function laneOf(
  view: FeastView,
  lane: { row: FeastRow; label: string },
  i: number,
): LaneSpec {
  const { window: w } = view;
  const year = chosenYear(view.state.year);
  const series = seriesOf(i);
  const runs = runsOf(view, lane.row);
  const last =
    view.years.filter((y) => y.row === lane.row).at(-1)?.year ?? w.min;
  const near = nearestRun(runs, year);
  const marks: LaneMark[] = [];
  const values: LaneSpec["values"][number][] = [];
  runs.forEach((run, n) => {
    const end = runs[n + 1]?.from ?? Math.max(last, run.to);
    marks.push({
      label: `${lane.label}, ${run.text}, from ${run.from} to ${end}`,
      at: at(w, run.from),
      span: (end - run.from) / (w.max - w.min),
      series,
      pattern: isTwice(run.text) ? "hatch" : "solid",
      ...(run.text === NO_DATE ? { empty: true } : {}),
    });
    values.push({ text: run.text, at: at(w, (run.from + end) / 2) });
  });
  runs.forEach((run, n) => {
    if (n === 0) return;
    marks.push({
      label: `${lane.label} changes to ${run.text} in ${run.from}`,
      at: at(w, run.from),
      series,
      emphasis: n === near,
    });
  });
  if (year !== null && year >= w.min && year <= w.max) {
    marks.push({ label: `Chosen year, ${year}`, at: at(w, year), series: 1 });
  }
  return { row: lane.row, label: lane.label, marks, values };
}

export function feastLanes(view: FeastView): {
  lanes: LaneSpec[];
  axis: SafeHtml;
} {
  return {
    lanes: rulesOf(view.state).map((lane, i) => laneOf(view, lane, i)),
    axis: yearAxis(view.window, TICK_EVERY),
  };
}

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

const COLUMNS = [
  { key: "year", header: "Year", align: "start", numeric: true },
  { key: "landing", header: "Lands on", align: "start", numeric: false },
  { key: "call", header: "Call", align: "start", numeric: false },
] as const;

/** The id of a lane's hand-off link; its hint is `<id>-hint`. */
export const handoffId = (row: FeastRow): string => `handoff-${row}`;

/** The rows of a lane's table: where the landing changes, is missing or is doubled. */
function rowsOf(lane: FeastLane | undefined, runs: readonly Run[]) {
  if (lane !== undefined && !lane.valid) {
    return [
      {
        year: "all",
        landing: REFUSED,
        call: `isValidHolidayRule(${ruleSource(lane.rule)})`,
      },
    ];
  }
  return runs.map((run) => ({
    year: String(run.from),
    landing: run.text,
    call: `holidayDates(rule, ${run.from})`,
  }));
}

/** One page per lane: its hand-off link above its table of changes, the nearest one marked. */
export function feastPages(
  view: FeastView,
  idOf: (name: string) => string,
): PageSpec[] {
  const year = chosenYear(view.state.year);
  return rulesOf(view.state).map(({ row, label }) => {
    const lane = view.facts?.lanes.find((l) => l.row === row);
    const runs = runsOf(view, row);
    const near = lane?.valid === false ? null : nearestRun(runs, year);
    return {
      row,
      label,
      body: html`${handoffRow({
        id: idOf(handoffId(row)),
        label: "Open this rule in the Holiday Rule Builder",
        href:
          lane === undefined
            ? undefined
            : (builderLink(lane, year) ?? undefined),
      })}${stepsPage(
        table({
          caption: `${label}: years where the date changes, is missing or lands twice`,
          columns: COLUMNS,
          rows: rowsOf(lane, runs),
          rowHeader: "year",
          layout: "fixed",
          stack: true,
          ...(near === null ? {} : { currentRow: near }),
        }),
      )}`,
    };
  });
}

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

/** What a hand-off link's hint says: nothing for a rule the library accepts. */
export const handoffHint = (lane: FeastLane | undefined): string =>
  lane === undefined || lane.valid
    ? ""
    : "The library refused this rule, so there is nothing to open.";

/** The sentence a screen reader hears for the chosen year. */
export function sentenceOf(view: FeastView): string {
  const { facts, lib } = view;
  if (facts === null || lib === null || facts.kind === "refused") {
    return refusedSentence("date");
  }
  const parts = facts.lanes.map((lane) => {
    const text = lane.valid
      ? inYearText(lib, lane.inYear, view.state.locale)
      : REFUSED;
    return `${lane.label} in ${view.state.year}: ${text}`;
  });
  return `${parts.join(". ")}.`;
}
