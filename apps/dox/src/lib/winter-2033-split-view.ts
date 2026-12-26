/**
 * Winter 2033 Split's pieces: the lanes and their pages, the plates of a lunar date, the line
 * under the lanes and the links. Each takes facts and returns what the page draws.
 */
import { RESOLUTION_LABELS } from "~/data/japanese-lunisolar";
import { html, type SafeHtml } from "~/widgets/builders/html";
import { table } from "~/widgets/builders/table";
import { tick } from "~/widgets/builders/timeline";
import type { ToolLinkItem } from "~/widgets/builders/tool-links";
import type {
  LanesPagerContent,
  LaneSpec,
  PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { monthLane } from "~/widgets/families/calendrical/month-lane";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import {
  READING_LINES,
  type ResolutionFrame,
} from "~/widgets/families/japanese/resolution-plates";
import { NO_DATE } from "./calendrical-text";
import { RESOLUTIONS } from "./japanese-reader";
import {
  markedDates,
  type LunarReading,
  type WinterFacts,
  type WinterRun,
  type WinterWindow,
} from "./winter-2033-split";
import { encodeWidgetPermalink } from "./widget-permalink";

const SAME_DATE = "All three resolutions give this date.";
const OTHER_DATES = "The resolutions give different dates.";
const BLANK_CELL = "\u00a0";
/** The month starts of the split a page lists; the rows are reserved before the library loads. */
export const PAGE_ROWS = 7;

// ---------------------------------------------------------------------------
// The lanes and their pages
// ---------------------------------------------------------------------------

/** A run's month as a lane writes it: the first run of lunar 2034 carries its year. */
function runText(run: WinterRun, runs: readonly WinterRun[]): string {
  const first = runs.find((r) => r.year === 2034);
  return run === first ? `${run.year} ${run.monthCode}` : run.monthCode;
}

/** A month code in a page's table: every month of lunar 2034 carries its year. */
const tableCode = (run: WinterRun): string =>
  run.year === 2034 ? `${run.year} ${run.monthCode}` : run.monthCode;

function pageBody(
  label: string,
  window: WinterWindow | null,
  lane: number,
): SafeHtml {
  const starts = window?.splitStarts[lane] ?? [];
  return table({
    caption: `Month starts in the split, ${label.toLowerCase()}`,
    layout: "fixed",
    widths: ["34%", "38%", "28%"],
    columns: [
      { key: "code", header: "Month", align: "start", numeric: false },
      { key: "start", header: "ISO start", align: "start", numeric: true },
      { key: "length", header: "Days", align: "end", numeric: true },
    ],
    rows: Array.from({ length: Math.max(PAGE_ROWS, starts.length) }, (_, i) => {
      const run = starts[i];
      return run === undefined
        ? { code: BLANK_CELL, start: BLANK_CELL, length: BLANK_CELL }
        : {
            code: tableCode(run),
            start: window!.days[run.from]!,
            length: String(run.daysInMonth),
          };
    }),
  });
}

/** One page per resolution: its month starts in the split. */
export const pagesOf = (window: WinterWindow | null): PageSpec[] =>
  RESOLUTIONS.map((resolution, i) => ({
    row: resolution,
    label: RESOLUTION_LABELS[resolution],
    body: pageBody(RESOLUTION_LABELS[resolution], window, i),
  }));

/** Where `iso` sits in the figure, or `null`. */
export function offsetOf(window: WinterWindow, iso: string): number | null {
  const at = window.days.indexOf(iso);
  return at < 0 ? null : at;
}

function lanesOf(window: WinterWindow | null, facts: WinterFacts | null) {
  const marked = facts === null ? [] : markedDates(facts);
  return RESOLUTIONS.map((resolution, i): LaneSpec => {
    const label = RESOLUTION_LABELS[resolution];
    if (window === null) {
      return { row: resolution, label, marks: [], values: [] };
    }
    const runs = window.lanes[i]!;
    return monthLane({
      row: resolution,
      label,
      runs: runs.map((run) => ({ ...run, text: runText(run, runs) })),
      days: window.days.length,
      at: offsetOf(window, marked[i] ?? ""),
      dayName: (offset) => window.days[offset]!,
      markOf: (_run, index, name) => ({
        label: name,
        series: 1,
        pattern: runs[index]!.differs ? "hatch" : "solid",
      }),
    });
  });
}

/** The first and last day of the figure, at its ends. */
function axisOf(window: WinterWindow | null): SafeHtml {
  if (window === null) return html``;
  return html`${tick({ at: 0, label: window.days[0]! })}${tick({
    at: 1,
    label: window.days[window.days.length - 1]!,
    end: true,
  })}`;
}

export const lanesContent = (
  window: WinterWindow | null,
  facts: WinterFacts | null,
): LanesPagerContent => ({
  axis: axisOf(window),
  lanes: lanesOf(window, facts),
  pages: pagesOf(window),
});

// ---------------------------------------------------------------------------
// The readouts
// ---------------------------------------------------------------------------

/** The longest lines the plates can show in either mode. */
export const PLATE_LINES: readonly string[] = [
  ...READING_LINES,
  SAME_DATE,
  OTHER_DATES,
];

/** The plates of a lunar date: each resolution's ISO date and weekday. */
export function lunarFrame(reading: LunarReading): ResolutionFrame {
  if (reading.kind === "refused") {
    return {
      plates: RESOLUTIONS.map(() => ({
        top: SIGNAL_TEXT,
        bottom: SIGNAL_TEXT,
        state: "signal" as const,
      })),
      line: "",
    };
  }
  const dates = new Set(reading.rows.map((row) => row.date));
  const none = dates.size === 1 && dates.has("");
  return {
    plates: reading.rows.map((row) => ({
      top: row.date || NO_DATE,
      bottom: row.weekday || NO_DATE,
      state: row.date === "" ? "muted" : "live",
    })),
    ...(dates.size > 1 ? { differs: "both" as const } : {}),
    line: none ? "" : dates.size === 1 ? SAME_DATE : OTHER_DATES,
  };
}

const listed = (words: readonly string[]): string =>
  words.length < 2
    ? words.join("")
    : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;

/** The line under the lanes: the shown dates the figure does not hold, or `""`. */
export function outsideText(window: WinterWindow, facts: WinterFacts): string {
  const outside = [...new Set(markedDates(facts))].filter(
    (iso) => iso !== "" && offsetOf(window, iso) === null,
  );
  if (outside.length === 0) return "";
  return `${listed(outside)} ${outside.length === 1 ? "is" : "are"} outside this figure.`;
}

/** The widest line `outsideText` writes. */
export const OUTSIDE_SAMPLE =
  "2025-07-25, 2025-08-23 and 2025-09-22 are outside this figure.";

// ---------------------------------------------------------------------------
// The links
// ---------------------------------------------------------------------------

/** The one ISO date every resolution shows, or `""` where they differ or there is none. */
function sharedDate(facts: WinterFacts | null): string {
  if (facts === null) return "";
  if (facts.mode === "date") {
    return facts.reading.kind === "read" ? facts.reading.iso : "";
  }
  const dates = new Set(markedDates(facts));
  return dates.size === 1 ? [...dates][0]! : "";
}

/** The other rokuyo tools, opened on the shown date or year. */
export function linksOf(facts: WinterFacts | null): ToolLinkItem[] {
  const date = sharedDate(facts);
  const year =
    date !== ""
      ? date.slice(0, 4)
      : facts?.mode === "lunar" && facts.reading.kind === "read"
        ? markedDates(facts)
            .find((iso) => iso !== "")
            ?.slice(0, 4)
        : undefined;
  return [
    {
      text: "Open in the Rokuyō Calendar",
      ...(date === ""
        ? {}
        : { href: encodeWidgetPermalink("rokuyo-calendar", { date }) }),
    },
    {
      text: "Open in the Rokuyō Day Finder",
      ...(year === undefined
        ? {}
        : {
            href: encodeWidgetPermalink("rokuyo-day-finder", {
              year,
              ...(date === "" ? {} : { date }),
            }),
          }),
    },
  ];
}
