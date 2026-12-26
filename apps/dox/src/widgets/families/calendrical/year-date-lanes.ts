/**
 * yearDateLanes: the content of a `lanesPager` over a run of years, a lane per calendar variant.
 * Neighbouring years with one ISO month and day are one mark with that month and day written on
 * it, and each variant's page is its table of years. No library call: the caller gives the ISO
 * dates and weekdays the library returned, `""` where it returned none.
 *
 * The shared layer holds no content: the row ids, labels, years, captions, headers and the name of
 * the first mark are the tool's.
 */
import { NO_DATE } from "~/lib/calendrical-text";
import { keyedRuns, type KeyedRun } from "~/lib/sample-runs";
import { WIDEST_DATE } from "~/lib/widest-date";
import { ROW_COUNT } from "~/lib/year-rows";
import { html, type SafeHtml } from "../../builders/html";
import { tick } from "../../builders/timeline";
import {
  blankRows,
  heldDate,
  heldPair,
  heldWord,
  yearTable,
} from "../yearly/year-rows";
import type { LanesPagerContent, LaneSpec, PageSpec } from "./lanes-pager";
import { along, alternateMarkOf, monthLane } from "./month-lane";
import styles from "./year-date-lanes.module.css";

export interface YearDateLanesInput {
  /** The lanes, in order: the pager row's id and its name. */
  rows: readonly { row: string; label: string }[];
  /** What each step is called, such as a year; empty before there is anything to show. */
  years: readonly (number | string)[];
  /** One list per row, one ISO date per year; `""` where there is none. */
  isos: readonly (readonly string[])[];
  /** The weekday beside each of `isos`, `""` beside `""`. */
  weekdays: readonly (readonly string[])[];
  words: {
    /** A table's caption, from its lane's name. */
    caption: (label: string) => string;
    /** The row header column, such as "Bangla year". */
    yearHeader: string;
    /** The widest texts a row header can say. */
    yearSamples: readonly string[];
    /** The first year's mark, before its name: "The first year". */
    first: string;
  };
}

type Column = "year" | "iso";

/** The widest English weekday name. */
const WEEKDAY_SAMPLES = ["Wednesday", NO_DATE];
const ISO_SAMPLES = [WIDEST_DATE, NO_DATE];

/** The month and day of the library's ISO date, `""` for none. */
const monthDayOf = (iso: string): string => iso.slice(-"MM-DD".length);

function laneOf(o: YearDateLanesInput, i: number): LaneSpec {
  const { row, label } = o.rows[i]!;
  const isos = o.isos[i] ?? [];
  const first = isos[0];
  return monthLane<KeyedRun>({
    row,
    label,
    runs: keyedRuns(isos, monthDayOf, (_, key) => key),
    days: ROW_COUNT,
    at: first ? 0 : null,
    atLabel: first ? `${o.words.first}, ${o.years[0]}` : "",
    markOf: alternateMarkOf,
    dayName: (offset) => `${o.years[offset]}`,
    under: true,
  });
}

function rowsOf(o: YearDateLanesInput, i: number): Record<Column, SafeHtml>[] {
  if (o.years.length === 0) {
    return blankRows(ROW_COUNT, {
      year: heldWord("–", o.words.yearSamples),
      iso: heldPair(
        heldDate("–", ISO_SAMPLES),
        heldWord(null, WEEKDAY_SAMPLES),
      ),
    });
  }
  return o.years.map((year, at) => {
    const iso = o.isos[i]![at]!;
    return {
      year: heldWord(String(year), o.words.yearSamples),
      iso: heldPair(
        heldDate(iso === "" ? NO_DATE : iso, ISO_SAMPLES),
        heldWord(o.weekdays[i]![at] || NO_DATE, WEEKDAY_SAMPLES),
      ),
    };
  });
}

function pageOf(o: YearDateLanesInput, i: number): PageSpec {
  const { row, label } = o.rows[i]!;
  const table = yearTable<Column>({
    caption: o.words.caption(label),
    columns: [
      {
        key: "year",
        header: o.words.yearHeader,
        align: "start",
        numeric: true,
      },
      {
        key: "iso",
        header: "ISO date and weekday",
        align: "end",
        numeric: true,
      },
    ],
    rows: rowsOf(o, i),
    rowHeader: "year",
    widths: [null, "54%"],
    currentRow: 0,
  });
  return {
    row,
    label,
    body: html`<div class="${styles.readings}">${table}</div>`,
  };
}

/** The lanes, scale and pages of up to `ROW_COUNT` years. */
export function yearDateLanes(o: YearDateLanesInput): LanesPagerContent {
  return {
    axis: html`${o.years.map((year, i) =>
      tick({ at: along(i, ROW_COUNT), label: String(year) }),
    )}`,
    lanes: o.rows.map((_, i) => laneOf(o, i)),
    pages: o.rows.map((_, i) => pageOf(o, i)),
  };
}
