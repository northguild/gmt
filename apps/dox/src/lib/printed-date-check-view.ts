/**
 * What a printed date check shows, from its facts: the plates, the answer line, the strip of
 * sixteen days and each lane's page. Kit builders only; no library call.
 */
import { html, tick, type SafeHtml } from "~/widgets/builders";
import {
  stepsPage,
  type LanesPagerContent,
  type LaneSpec,
  type PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import {
  along,
  alternateMarkOf,
  monthLane,
} from "~/widgets/families/calendrical/month-lane";
import styles from "~/widgets/families/calendrical/printed-date-check.module.css";
import type { variantPlates } from "~/widgets/families/calendrical/variant-plates";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import {
  heldDate,
  heldWord,
  yearTable,
} from "~/widgets/families/yearly/year-rows";
import { NO_DATE } from "./calendrical-text";
import type { PrintedFacts } from "./printed-date-check";
import type { KeyedRun } from "./sample-runs";

const NO_ISO_DATE = "no ISO date";
const PAPER_ROW = "paper";
const PAPER_LABEL = "On the paper";
/** How many days lie between the scale's ticks. */
const TICK_EVERY = 4;

type Plates = ReturnType<typeof variantPlates>;

interface PrintedDate {
  daysInMonth: number;
  daysInYear: number;
}

interface PrintedViewConfig<V extends string, D extends PrintedDate> {
  variants: readonly V[];
  labelOf: Record<V, string>;
  /** The lane, page and pager row of a variant. */
  rowOf(variant: V): string;
  /** A calendar date as text. */
  dateText(date: NoInfer<D>): string;
  /** The longest text `dateText` can write. */
  widestDate: string;
  /** The sentence under the plates, and every sentence it can say. */
  lineOf(facts: PrintedFacts<V, D>): string;
  lineSamples: readonly string[];
  /** What the calendar calls a variant, as in `Rule`. */
  noun: string;
  /** The ISO date plates, one per variant. */
  plates: Plates;
}

type Column = "what" | "value";

function pageTable(
  caption: string,
  rows: readonly Record<Column, SafeHtml>[],
): SafeHtml {
  return html`<div class="${styles.readings}">${yearTable<Column>({
    caption,
    columns: [
      { key: "what", header: "Reading", align: "start", numeric: false },
      { key: "value", header: "Value", align: "end", numeric: true },
    ],
    rows,
    rowHeader: "what",
    widths: ["46%", null],
  })}</div>`;
}

/** A row's name never changes, so it reserves nothing and wraps where the column is narrow. */
const what = (text: string): SafeHtml => html`${text}`;

function platesOf<V extends string, D>(
  facts: PrintedFacts<V, D> | null,
  plates: Plates,
): Parameters<Plates["frame"]>[0] {
  const none = { line: "", lineSamples: [] };
  if (facts === null) return { ...plates.uniform("–", "muted"), ...none };
  if (facts.answer.kind === "refused-text") {
    return { ...plates.uniform(SIGNAL_TEXT, "signal"), ...none };
  }
  return {
    ...none,
    ...(new Set(facts.isos).size > 1 ? { differs: "both" as const } : {}),
    plates: facts.isos.map((iso, i) =>
      iso === ""
        ? { top: NO_DATE, bottom: NO_DATE, state: "muted" as const }
        : { top: iso, bottom: facts.weekdays[i]!, state: "live" as const },
    ),
  };
}

function paperLane<V extends string, D>(
  facts: PrintedFacts<V, D> | null,
): LaneSpec {
  const strip = facts?.strip;
  const lane = { row: PAPER_ROW, label: PAPER_LABEL };
  if (!strip) return { ...lane, marks: [], values: [] };
  const { at, note } = strip.paper;
  if (at !== null) {
    return {
      ...lane,
      marks: [
        {
          label: `The ISO date on the paper, ${facts.state.date}`,
          at: along(at + 0.5, strip.window.dates.length),
          emphasis: true,
        },
      ],
      values: [],
    };
  }
  return {
    ...lane,
    marks: [{ label: note, at: 0, span: 1, pattern: "dotted" }],
    values: [{ text: note, at: 0.5, keep: true }],
  };
}

function variantLane<V extends string, D extends PrintedDate>(
  config: PrintedViewConfig<V, D>,
  variant: V,
  facts: PrintedFacts<V, D> | null,
): LaneSpec {
  const dates = facts?.strip?.window.dates ?? [];
  const lane = facts?.strip?.lanes[variant];
  const at = lane?.at ?? null;
  return monthLane<KeyedRun>({
    row: config.rowOf(variant),
    label: config.labelOf[variant],
    runs: lane?.runs ?? [],
    days: dates.length || 1,
    at,
    atLabel: at === null ? "" : `The printed date, ${dates[at]}`,
    markOf: alternateMarkOf,
    dayName: (offset) => dates[offset]!,
    under: true,
  });
}

/** A value of a reading of the typed ISO date: none typed, refused, or the library's. */
function value<V extends string, D extends PrintedDate>(
  config: PrintedViewConfig<V, D>,
  facts: PrintedFacts<V, D> | null,
  text: string | null,
): SafeHtml {
  const samples = [config.widestDate, "366 days", NO_ISO_DATE];
  if (facts?.refusedDate) return heldDate(null, samples);
  return heldWord(text ?? NO_ISO_DATE, samples);
}

function variantPage<V extends string, D extends PrintedDate>(
  config: PrintedViewConfig<V, D>,
  variant: V,
  i: number,
  facts: PrintedFacts<V, D> | null,
): PageSpec {
  const date = facts?.readings[i] ?? null;
  const label = config.labelOf[variant];
  const table = pageTable(`The ISO date on the paper, ${label}`, [
    {
      what: what("The ISO date reads"),
      value: value(config, facts, date && config.dateText(date)),
    },
    {
      what: what("Days in its month"),
      value: value(config, facts, date && `${date.daysInMonth} days`),
    },
    {
      what: what("Days in its year"),
      value: value(config, facts, date && `${date.daysInYear} days`),
    },
  ]);
  return { row: config.rowOf(variant), label, body: stepsPage(table) };
}

function paperPage<V extends string, D extends PrintedDate>(
  config: PrintedViewConfig<V, D>,
  facts: PrintedFacts<V, D> | null,
): PageSpec {
  const table = pageTable(
    `The ISO date on the paper under each ${config.noun.toLowerCase()}`,
    config.variants.map((variant, i) => {
      const date = facts?.readings[i] ?? null;
      return {
        what: what(config.labelOf[variant]),
        value: value(config, facts, date && config.dateText(date)),
      };
    }),
  );
  return { row: PAPER_ROW, label: PAPER_LABEL, body: stepsPage(table) };
}

function lanesContent<V extends string, D extends PrintedDate>(
  config: PrintedViewConfig<V, D>,
  facts: PrintedFacts<V, D> | null,
  labelOf: (iso: string) => string,
): LanesPagerContent {
  const dates = facts?.strip?.window.dates ?? [];
  return {
    axis: html`${dates.map((iso, i) =>
      i % TICK_EVERY === 0
        ? tick({ at: along(i, dates.length), label: labelOf(iso) })
        : "",
    )}`,
    lanes: [
      ...config.variants.map((v) => variantLane(config, v, facts)),
      paperLane(facts),
    ],
    pages: [
      ...config.variants.map((v, i) => variantPage(config, v, i, facts)),
      paperPage(config, facts),
    ],
  };
}

/** The ISO date to open: the typed one, else the one date every variant gives. */
export function dayOf<V extends string, D>(
  facts: PrintedFacts<V, D> | null,
): string | undefined {
  if (facts === null || facts.answer.kind === "refused-text") return undefined;
  if (facts.state.date !== "") {
    return facts.refusedDate ? undefined : facts.state.date;
  }
  const [first] = facts.isos;
  return first !== "" && facts.isos.every((iso) => iso === first)
    ? first
    : undefined;
}

export function printedDateView<V extends string, D extends PrintedDate>(
  config: PrintedViewConfig<V, D>,
) {
  return {
    /** The plates for a reading; `null` before the library has read anything. */
    platesOf: (facts: PrintedFacts<V, D> | null) =>
      platesOf(facts, config.plates),

    /** The answer line in its reserved box. */
    answerLine(facts: PrintedFacts<V, D> | null): SafeHtml {
      const text = facts === null ? "" : config.lineOf(facts);
      return reservedText({
        text,
        state: facts?.answer.kind === "refused-text" ? "signal" : "live",
        samples: config.lineSamples,
        wrap: true,
      });
    },

    keyItems: [
      {
        series: 1,
        words: `A month of the ${config.noun.toLowerCase()}, in two colours by turns`,
      },
      { series: 1, ringed: true, words: "The printed date" },
      { series: 1, pattern: "dotted", words: "No ISO date to mark" },
    ] as const,

    /** The lanes and pages of one reading. `labelOf` writes a day on the scale. */
    lanesContent: (
      facts: PrintedFacts<V, D> | null,
      labelOf: (iso: string) => string,
    ) => lanesContent(config, facts, labelOf),
  };
}
