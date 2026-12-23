/**
 * Bangla Anniversary Dates' chart: a lane per rule over eight Bangla years, each run of years with
 * one ISO month and day written along it, and each rule's table of years. No library call.
 */
import { RULE_LABELS } from "~/data/bangla-calendar";
import { html, tick, type SafeHtml } from "~/widgets/builders";
import {
  stepsPage,
  type LanesPagerContent,
  type LaneSpec,
  type PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { along, monthLane } from "~/widgets/families/calendrical/month-lane";
import {
  blankRows,
  heldDate,
  heldWord,
  yearTable,
} from "~/widgets/families/yearly/year-rows";
import styles from "~/widgets/tools/bangla-anniversary-dates.module.css";
import type { YearsFacts } from "./bangla-anniversary-dates";
import { RULES } from "./bangla-reader";
import { NO_DATE } from "./calendrical-text";
import { keyedRuns, type KeyedRun } from "./sample-runs";
import { WIDEST_DATE } from "./widest-date";
import { ROW_COUNT } from "./year-rows";

export const KEY_ITEMS = [
  { series: 1, words: "Years with one ISO month and day" },
  { series: 1, ringed: true, words: "The first year" },
  { series: 1, pattern: "dotted", words: "No date that year" },
] as const;

const rowOf = (rule: string): string => `rule-${rule}`;

/** The month and day of the library's ISO date, `""` for none. */
const monthDayOf = (iso: string): string => iso.slice(-"MM-DD".length);

function ruleLane(i: number, facts: YearsFacts | null): LaneSpec {
  const rule = RULES[i]!;
  const isos = facts?.isos[i] ?? [];
  const first = isos[0];
  return monthLane<KeyedRun>({
    row: rowOf(rule),
    label: RULE_LABELS[rule],
    runs: keyedRuns(isos, monthDayOf, (_, key) => key),
    days: ROW_COUNT,
    at: first ? 0 : null,
    atLabel: first ? `The first year, ${facts!.years[0]}` : "",
    markOf: (_, index, name) => ({
      label: name,
      series: index % 2 === 0 ? 1 : 3,
      pattern: index % 2 === 0 ? "solid" : "hatch",
    }),
    dayName: (offset) => `${facts!.years[offset]}`,
    under: true,
  });
}

type Column = "year" | "iso" | "weekday";

const YEAR_SAMPLES = ["-272414"];
/** The widest English weekday name. */
const WEEKDAY_SAMPLES = ["Wednesday", NO_DATE];
const ISO_SAMPLES = [WIDEST_DATE, NO_DATE];

function rowsOf(
  i: number,
  facts: YearsFacts | null,
): Record<Column, SafeHtml>[] {
  if (facts === null) {
    return blankRows(ROW_COUNT, {
      year: heldWord("–", YEAR_SAMPLES),
      iso: heldDate("–", ISO_SAMPLES),
      weekday: heldWord(null, WEEKDAY_SAMPLES),
    });
  }
  return facts.years.map((year, at) => {
    const iso = facts.isos[i]![at]!;
    return {
      year: heldWord(String(year), YEAR_SAMPLES),
      iso: heldDate(iso === "" ? NO_DATE : iso, ISO_SAMPLES),
      weekday: heldWord(facts.weekdays[i]![at] || NO_DATE, WEEKDAY_SAMPLES),
    };
  });
}

function rulePage(i: number, facts: YearsFacts | null): PageSpec {
  const rule = RULES[i]!;
  const table = yearTable<Column>({
    caption: `ISO dates by Bangla year, ${RULE_LABELS[rule]}`,
    columns: [
      { key: "year", header: "Bangla year", align: "start", numeric: true },
      { key: "iso", header: "ISO date", align: "end", numeric: true },
      { key: "weekday", header: "Weekday", align: "end", numeric: false },
    ],
    rows: rowsOf(i, facts),
    rowHeader: "year",
    widths: ["26%", null, "34%"],
    currentRow: 0,
  });
  return {
    row: rowOf(rule),
    label: RULE_LABELS[rule],
    body: stepsPage(html`<div class="${styles.readings}">${table}</div>`),
  };
}

/** The lanes and pages of eight years; empty lanes and held tables for `null`. */
export function lanesContent(facts: YearsFacts | null): LanesPagerContent {
  return {
    axis: html`${(facts?.years ?? []).map((year, i) =>
      tick({ at: along(i, ROW_COUNT), label: String(year) }),
    )}`,
    lanes: RULES.map((_, i) => ruleLane(i, facts)),
    pages: RULES.map((_, i) => rulePage(i, facts)),
  };
}
