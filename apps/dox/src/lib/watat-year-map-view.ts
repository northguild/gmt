/**
 * What Watat Year Map writes on screen, as markup: the grid of years, the plates that count each
 * kind, the chosen year's lane and page, the notes and the links. Built from the kit (`dayGrid`,
 * `signalPlates`, `monthLane`, `monthRowsPage`, `reservedText`, `toolLinks`);
 * `watat-year-map-mount.ts` places it.
 *
 * Every class and count is the library's, read by `watat-year-map.ts`. Text the library refused
 * is NO SIGNAL; a year it does not read is a correct answer in words, never amber.
 */
import { BURMESE_RANGE } from "~/data/calendar-ranges";
import { html, toolLinks, type SafeHtml } from "~/widgets/builders";
import { tick } from "~/widgets/builders/timeline";
import {
  dayGrid,
  type DayGridRow,
} from "~/widgets/families/calendrical/day-grid";
import type {
  LaneSpec,
  PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { monthLane } from "~/widgets/families/calendrical/month-lane";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { type SignalPlate } from "~/widgets/families/holiday/signal-plates";
import styles from "~/widgets/tools/watat-year-map.module.css";
import { rangeSentence } from "./calendar-range";
import {
  NO_CALENDAR_DATE,
  SIGNAL_TEXT,
  refusedSentence,
} from "./calendrical-text";
import { lunarYearNote } from "./lunar-calendars";
import { isLeapCode } from "./lunar-reader";
import { monthRowsPage } from "./month-rows-page";
import {
  ROW_COUNT,
  ROW_WIDTH,
  type WatatCell,
  type WatatWindow,
  type WatatYearFacts,
} from "./watat-year-map";
import { encodeWidgetPermalink } from "./widget-permalink";

type Mark = DayGridRow["marks"][number];

// ---------------------------------------------------------------------------
// Plates
// ---------------------------------------------------------------------------

/** The widest count a plate can hold: every cell of the window. */
const WIDEST_COUNT = String(ROW_COUNT * ROW_WIDTH);

const PLATES = [
  { kind: "common", caption: "Common", series: 1 },
  { kind: "watat", caption: "Watat", series: 2 },
  { kind: "big watat", caption: "Big watat", series: 3 },
] as const;

/**
 * The counts of the window. `null` (a first year the library refused) is NO SIGNAL; while the
 * window is being read (`reading`) the plates are blank and keep their size.
 */
export function watatPlates(
  window: WatatWindow | null,
  reading: boolean,
): SignalPlate[] {
  return PLATES.map(({ kind, caption, series }) => ({
    caption,
    value: reading ? "" : window === null ? null : String(window.counts[kind]),
    line: window === null ? "" : "years in view",
    lineSamples: ["years in view"],
    series,
    samples: [WIDEST_COUNT],
  }));
}

// ---------------------------------------------------------------------------
// The grid
// ---------------------------------------------------------------------------

/** A row label with no text, so a row with no reading is as tall as one with a year. */
const NO_LABEL = "\u00a0";

const WORDS = {
  chosen: "Chosen year",
  watat: "Watat year",
  big: "Big watat year",
} as const;

/** The first and last cell of a row the library reads, counted from 1; `null` for a row with none. */
function readSpan(cells: readonly WatatCell[]): [number, number] | null {
  const read = cells.flatMap((c, i) => (c.kind === "none" ? [] : [i + 1]));
  return read.length === 0 ? null : [read[0]!, read[read.length - 1]!];
}

/** The marks of one cell: the chosen year, and a ring for a watat year with a hatch on a big one. */
function marksOf(cell: WatatCell, day: number, chosen: number | null): Mark[] {
  const marks: Mark[] = [];
  if (cell.year === chosen)
    marks.push({ day, key: "chosen", word: WORDS.chosen });
  if (cell.kind === "watat") {
    marks.push({ day, key: "first", word: WORDS.watat });
  } else if (cell.kind === "big watat") {
    marks.push({ day, key: "first", word: WORDS.big });
    marks.push({ day, key: "marked", word: WORDS.big, listed: false });
  }
  return marks;
}

/** The grid's rows: one per 19 years; blank rows when there is no window, so the grid keeps its height. */
export function gridRows(
  window: WatatWindow | null,
  chosen: number | null,
  sinceYear: number,
): DayGridRow[] {
  if (window === null) {
    return Array.from({ length: ROW_COUNT }, () => ({
      label: NO_LABEL,
      days: 0,
      marks: [],
    }));
  }
  const edge = window.rows.findIndex(
    (cells) => cells[0]!.year + ROW_WIDTH - 1 >= sinceYear,
  );
  return window.rows.map((cells, index): DayGridRow => {
    const first = cells[0]!.year;
    const span = readSpan(cells);
    return {
      label: String(first),
      days: span === null ? 0 : span[1],
      from: span === null ? 1 : span[0],
      base: first - 1,
      since: index === edge,
      marks: cells.flatMap((cell, i) => marksOf(cell, i + 1, chosen)),
    };
  });
}

export function gridLabel(window: WatatWindow | null): string {
  if (window === null) return "Burmese years, no reading";
  const last = window.rows[ROW_COUNT - 1]![ROW_WIDTH - 1]!.year;
  return `Burmese years ${window.firstYear} to ${last}, ${ROW_WIDTH} to a row. A common year has no mark.`;
}

const GRID_LEGEND = [
  ["chosen", WORDS.chosen],
  ["first", WORDS.watat],
  ["marked", WORDS.big],
] as const;
export const GRID_UNIT = "year";

export function yearGrid(
  part: string,
  window: WatatWindow | null,
  chosen: number | null,
  sinceYear: number,
): SafeHtml {
  return dayGrid({
    part,
    label: gridLabel(window),
    columns: ROW_WIDTH,
    rows: gridRows(window, chosen, sinceYear),
    legend: GRID_LEGEND,
    unit: GRID_UNIT,
  });
}

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

/** The line about the rule's start, for a window that starts before it; one slot that keeps its room. */
export function sinceLine(window: WatatWindow | null): SafeHtml {
  const text =
    window === null ? null : lunarYearNote(["burmese"], window.firstYear);
  return reservedText({
    text: text ?? "",
    state: text === null ? "off" : "live",
    samples: [lunarYearNote(["burmese"], -Infinity, Infinity) ?? ""],
    wrap: true,
  });
}

/** The line about years the library does not read, in a window that holds one or a year chosen outside. */
export function rangeLine(
  window: WatatWindow | null,
  year: WatatYearFacts | null,
): SafeHtml {
  const holds = window?.counts.none ?? 0;
  const text =
    year?.kind === "out-of-range" || holds > 0 ? NO_CALENDAR_DATE : "";
  const state =
    year?.kind === "refused" || window === null
      ? "signal"
      : text === ""
        ? "off"
        : "live";
  return reservedText({
    text: state === "signal" ? SIGNAL_TEXT : text,
    state,
    samples: [NO_CALENDAR_DATE, SIGNAL_TEXT],
    format: (line) => html`${line}`,
  });
}

/** What the chosen year's class is, in words. */
const kindWords = (cell: WatatCell): string =>
  cell.kind === "common"
    ? "a common year"
    : cell.kind === "watat"
      ? "a watat year"
      : "a big watat year";

/** The sentence a screen reader hears for the window and the chosen year. */
export function sentenceOf(
  window: WatatWindow | null,
  year: WatatYearFacts | null,
): string {
  if (window === null) return refusedSentence("year");
  const { counts } = window;
  const head = `Years ${window.firstYear} to ${window.rows[ROW_COUNT - 1]![ROW_WIDTH - 1]!.year}: ${counts.common} common, ${counts.watat} watat, ${counts["big watat"]} big watat.`;
  if (year === null) return head;
  if (year.kind === "refused") {
    return `${head} ${refusedSentence("year")}`;
  }
  if (year.kind === "out-of-range") {
    return `${head} Year ${year.year} has ${NO_CALENDAR_DATE}. ${rangeSentence(BURMESE_RANGE.first, BURMESE_RANGE.last)}`;
  }
  return `${head} Year ${year.year} is ${kindWords(year.cell)}${year.daysInYear === null ? "" : `, ${year.daysInYear} days`}.`;
}

// ---------------------------------------------------------------------------
// The year's lane and page
// ---------------------------------------------------------------------------

const YEAR_ROW = "year";
const days = (n: number): string => (n === 1 ? "1 day" : `${n} days`);

/** The months along a lane of `daysInYear` days: each run is the library's own month length. */
export function yearLanes(facts: WatatYearFacts | null): {
  lanes: LaneSpec[];
  axis: SafeHtml;
} {
  const ready = facts?.kind === "ready" ? facts : null;
  let from = 0;
  const runs = (ready?.months ?? []).map((m) => {
    const length = m.days ?? 0;
    const run = {
      from,
      to: from + length - 1,
      text: m.code,
      first: m.first,
      length: m.days,
      leap: isLeapCode(m.code),
    };
    from += length;
    return run;
  });
  const total = Math.max(1, from);
  const lane = monthLane({
    row: YEAR_ROW,
    label: ready === null ? "Year" : `Year ${ready.year}`,
    runs,
    days: total,
    at: null,
    markOf: (run, n) => ({
      label: `${run.text}${run.leap ? ", extra month" : ""}, from ${run.first}${run.length === null ? "" : `, ${days(run.length)}`}`,
      series: 1,
      pattern: run.leap ? "cross" : n % 2 === 0 ? "solid" : "outline",
    }),
  });
  const axis =
    ready === null || runs.length === 0
      ? html``
      : html`${tick({ at: 0, label: runs[0]!.first })}${tick({
          at: 1,
          label: days(total),
          end: true,
        })}`;
  return { lanes: [lane], axis };
}

/** The line about the year's length, as the library counted it. */
const daysLine = (facts: WatatYearFacts | null): string =>
  facts?.kind === "ready" && facts.daysInYear !== null
    ? `The year has ${days(facts.daysInYear)}.`
    : "";

/** The line about Nayon's 30th day: the library's own answer to building it. */
const nayonLine = (facts: WatatYearFacts | null): string =>
  facts?.kind !== "ready"
    ? ""
    : facts.nayon30 === ""
      ? "M03 has no day 30."
      : `M03 has 30 days: day 30 is ${facts.nayon30}.`;

const LINE_SAMPLES = [
  "The year has 999 days.",
  "M03 has 30 days: day 30 is +275760-09-13.",
];

/** The chosen year's page: its length, Nayon's last day and a table of its months. */
export function yearPages(facts: WatatYearFacts | null): PageSpec[] {
  const ready = facts?.kind === "ready" ? facts : null;
  return [
    {
      row: YEAR_ROW,
      label: ready === null ? "Year" : `Year ${ready.year}`,
      body: html`<p class="${styles.line}">${reservedText({ text: daysLine(facts), samples: LINE_SAMPLES, wrap: true })}</p><p class="${styles.line}">${reservedText({ text: nayonLine(facts), samples: LINE_SAMPLES, wrap: true })}</p>${monthRowsPage(
        ready === null ? "Months" : `Months of ${ready.year}`,
        ready?.months ?? [],
      )}`,
    },
  ];
}

// ---------------------------------------------------------------------------
// Links
// ---------------------------------------------------------------------------

/** Links to the tools that read the same calendar. */
export function linksOf(): SafeHtml {
  return toolLinks({
    label: "Open another tool",
    links: [
      {
        text: "See where New Year falls in New Year Inside Tagu",
        href: encodeWidgetPermalink("new-year-inside-tagu", {}),
      },
      {
        text: "Read a day by its fortnight in Waxing and Waning Dates",
        href: encodeWidgetPermalink("waxing-and-waning-dates", {}),
      },
      {
        text: "See eight years of a window in Lent Window Across Years",
        href: encodeWidgetPermalink("lent-window", {}),
      },
      {
        text: "Set two calendars side by side in Lunar Calendars Compared",
        href: encodeWidgetPermalink("lunar-calendars-compared", {}),
      },
    ],
  });
}
