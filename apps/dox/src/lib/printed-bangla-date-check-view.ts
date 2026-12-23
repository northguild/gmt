/**
 * What the Printed Bangla Date Check shows, from its facts: the three plates, the answer line, the
 * strip of sixteen days, each lane's page and the link on. Kit builders only; no library call.
 */
import { RULE_LABELS } from "~/data/bangla-calendar";
import { html, tick, toolLinks, type SafeHtml } from "~/widgets/builders";
import {
  isoPlates,
  WIDEST_BANGLA_DATE,
} from "~/widgets/families/bangla/rule-plates";
import {
  stepsPage,
  type LanesPagerContent,
  type LaneSpec,
  type PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { along, monthLane } from "~/widgets/families/calendrical/month-lane";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import {
  heldDate,
  heldWord,
  yearTable,
} from "~/widgets/families/yearly/year-rows";
import styles from "~/widgets/tools/printed-bangla-date-check.module.css";
import { banglaDateText, RULES } from "./bangla-reader";
import { NO_DATE } from "./calendrical-text";
import type { KeyedRun } from "./sample-runs";
import { encodeWidgetPermalink } from "./widget-permalink";
import {
  LINE_SAMPLES,
  lineOf,
  type PrintedFacts,
} from "./printed-bangla-date-check";

const NO_ISO_DATE = "no ISO date";

/** The plates for a reading; `null` before the library has read anything. */
export function platesOf(
  facts: PrintedFacts | null,
): Parameters<typeof isoPlates.frame>[0] {
  const none = { line: "", lineSamples: [] };
  if (facts === null) return { ...isoPlates.uniform("–", "muted"), ...none };
  if (facts.answer.kind === "refused-text") {
    return { ...isoPlates.uniform(SIGNAL_TEXT, "signal"), ...none };
  }
  return {
    ...none,
    differs: new Set(facts.isos).size > 1,
    plates: facts.isos.map((iso, i) =>
      iso === ""
        ? { top: NO_DATE, bottom: NO_DATE, state: "muted" as const }
        : { top: iso, bottom: facts.weekdays[i]!, state: "live" as const },
    ),
  };
}

/** The answer line in its reserved box. */
export function answerLine(facts: PrintedFacts | null): SafeHtml {
  const text = facts === null ? "" : lineOf(facts);
  return reservedText({
    text,
    state: facts?.answer.kind === "refused-text" ? "signal" : "live",
    samples: LINE_SAMPLES,
    wrap: true,
  });
}

const rowOf = (rule: string): string => `rule-${rule}`;
const PAPER_ROW = "paper";
const PAPER_LABEL = "On the paper";

export const KEY_ITEMS = [
  { series: 1, words: "A month of the rule" },
  { series: 1, ringed: true, words: "The printed date" },
  { series: 1, pattern: "dotted", words: "No ISO date to mark" },
] as const;

function ruleLane(
  rule: (typeof RULES)[number],
  facts: PrintedFacts | null,
): LaneSpec {
  const dates = facts?.strip?.window.dates ?? [];
  const lane = facts?.strip?.lanes[rule];
  const at = lane?.at ?? null;
  return monthLane<KeyedRun>({
    row: rowOf(rule),
    label: RULE_LABELS[rule],
    runs: lane?.runs ?? [],
    days: dates.length || 1,
    at,
    atLabel: at === null ? "" : `The printed date, ${dates[at]}`,
    markOf: (_, index, name) => ({
      label: name,
      series: index % 2 === 0 ? 1 : 3,
      pattern: index % 2 === 0 ? "solid" : "hatch",
    }),
    dayName: (offset) => dates[offset]!,
    under: true,
  });
}

function paperLane(facts: PrintedFacts | null): LaneSpec {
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

const VALUE_SAMPLES = [WIDEST_BANGLA_DATE, "366 days", NO_ISO_DATE];

/** A value of a reading of the typed ISO date: none typed, refused, or the library's. */
function value(facts: PrintedFacts | null, text: string | null): SafeHtml {
  if (facts?.refusedDate) return heldDate(null, VALUE_SAMPLES);
  return heldWord(text ?? NO_ISO_DATE, VALUE_SAMPLES);
}

const WHAT_SAMPLES = ["The ISO date reads", "Days in its month"];
const what = (text: string): SafeHtml => heldWord(text, WHAT_SAMPLES);

function rulePage(
  rule: (typeof RULES)[number],
  i: number,
  facts: PrintedFacts | null,
): PageSpec {
  const date = facts?.readings[i] ?? null;
  const table = pageTable(`The ISO date on the paper, ${RULE_LABELS[rule]}`, [
    {
      what: what("The ISO date reads"),
      value: value(facts, date && banglaDateText(date)),
    },
    {
      what: what("Days in its month"),
      value: value(facts, date && `${date.daysInMonth} days`),
    },
    {
      what: what("Days in its year"),
      value: value(facts, date && `${date.daysInYear} days`),
    },
  ]);
  return { row: rowOf(rule), label: RULE_LABELS[rule], body: stepsPage(table) };
}

function paperPage(facts: PrintedFacts | null): PageSpec {
  const table = pageTable(
    "The ISO date on the paper under each rule",
    RULES.map((rule, i) => {
      const date = facts?.readings[i] ?? null;
      return {
        what: what(RULE_LABELS[rule]),
        value: value(facts, date && banglaDateText(date)),
      };
    }),
  );
  return { row: PAPER_ROW, label: PAPER_LABEL, body: stepsPage(table) };
}

/** How many days lie between the scale's ticks. */
const TICK_EVERY = 4;

/** The lanes and pages of one reading. `labelOf` writes a day on the scale. */
export function lanesContent(
  facts: PrintedFacts | null,
  labelOf: (iso: string) => string,
): LanesPagerContent {
  const dates = facts?.strip?.window.dates ?? [];
  return {
    axis: html`${dates.map((iso, i) =>
      i % TICK_EVERY === 0
        ? tick({ at: along(i, dates.length), label: labelOf(iso) })
        : "",
    )}`,
    lanes: [...RULES.map((rule) => ruleLane(rule, facts)), paperLane(facts)],
    pages: [
      ...RULES.map((rule, i) => rulePage(rule, i, facts)),
      paperPage(facts),
    ],
  };
}

/** The ISO date to open: the typed one, else the one date all three rules give. */
function dayOf(facts: PrintedFacts | null): string | undefined {
  if (facts === null || facts.answer.kind === "refused-text") return undefined;
  if (facts.state.date !== "") {
    return facts.refusedDate ? undefined : facts.state.date;
  }
  const [first] = facts.isos;
  return first !== "" && facts.isos.every((iso) => iso === first)
    ? first
    : undefined;
}

export function linksOf(facts: PrintedFacts | null): SafeHtml {
  const date = dayOf(facts);
  const state =
    facts === null || facts.answer.kind === "refused-text"
      ? undefined
      : facts.state;
  return toolLinks({
    label: "Open this day in another tool",
    links: [
      {
        text: "This day under all three rules",
        href:
          date === undefined
            ? undefined
            : encodeWidgetPermalink("bangla-rule-split", { date }),
      },
      {
        text: "This day in eight years",
        href:
          state &&
          encodeWidgetPermalink("bangla-anniversary-dates", {
            year: state.year,
            monthCode: state.monthCode,
            day: state.day,
          }),
      },
    ],
  });
}
