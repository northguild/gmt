/**
 * Nanakshahi Dates Across Years: the anniversary family's markup and mount, bound to the
 * Nanakshahi calendar of 2003, with a week grid of the eight years as its chart.
 */
import { MONTH_CHOICES } from "~/data/nanakshahi-calendar";
import {
  ANNIVERSARY_PRESETS,
  CUSTOM_PRESET_ID,
} from "~/data/nanakshahi-dates-across-years-presets";
import { html } from "~/widgets/builders";
import {
  dayGrid,
  paintDayGrid,
  type DayGridRow,
} from "~/widgets/families/calendrical/day-grid";
import { variantPlates } from "~/widgets/families/calendrical/variant-plates";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import {
  calendarPlates,
  datePlates,
  variantLabels,
} from "~/widgets/families/nanakshahi/date-plates";
import styles from "~/widgets/tools/nanakshahi-dates-across-years.module.css";
import { anniversaryMount } from "./anniversary-dates-mount";
import {
  anniversaryTemplate,
  yearBoundsAround,
} from "./anniversary-dates-template";
import { anniversaryView } from "./anniversary-dates-view";
import { NO_DATE } from "./calendrical-text";
import {
  isSeeded,
  laterFacts,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  yearsFacts,
  type YearsFacts,
} from "./nanakshahi-dates-across-years";
import {
  linksOf,
  MARK_WORDS,
  summaryOf,
  weekColumns,
  weekRows,
  YEARS_LINES,
  yearsLine,
} from "./nanakshahi-dates-across-years-view";
import { loadNanakshahiLib, type NanakshahiLib } from "./nanakshahi-lib";
import { nanakshahiDateText, VARIANTS } from "./nanakshahi-reader";
import { WIDEST_DATE } from "./widest-date";
import { ROW_COUNT } from "./year-rows";

export type { NanakshahiDatesAcrossYearsArgs } from "./nanakshahi-dates-across-years";

/** The first year's plate: the weekday, large, over the ISO date. */
const weekdayPlates = variantPlates({
  labels: variantLabels,
  // The widest English weekday name.
  topGhosts: ["Wednesday", NO_DATE, SIGNAL_TEXT],
  bottomGhosts: [WIDEST_DATE, NO_DATE, SIGNAL_TEXT],
  lineSamples: YEARS_LINES,
});

const view = anniversaryView({
  plates: datePlates,
  dateText: nanakshahiDateText,
  landingLine:
    "The Nanakshahi date it lands on, and the duration from the first year's date.",
});

function platesOf(
  facts: YearsFacts | null,
  loaded: boolean,
  lib?: NanakshahiLib,
): Parameters<typeof weekdayPlates.frame>[0] {
  if (facts === null || lib === undefined) {
    return loaded
      ? weekdayPlates.uniform(SIGNAL_TEXT, "signal")
      : weekdayPlates.uniform("–", "muted");
  }
  const iso = facts.isos[0]![0]!;
  return {
    plates: [
      iso === ""
        ? { top: NO_DATE, bottom: NO_DATE, state: "muted" }
        : { top: facts.weekdays[0]![0]!, bottom: iso, state: "live" },
    ],
    line: yearsLine(lib, facts),
  };
}

/** The grid with no answer: its rows keep their places. */
const BLANK_ROWS: readonly DayGridRow[] = Array.from(
  { length: ROW_COUNT },
  () => ({ label: "–", days: 7, end: "–", marks: [] }),
);

const WEEK = {
  label: "Eight years, one row each, on the seven days of the week",
  unit: "day",
} as const;

const markup = {
  widget: "nanakshahi-dates-across-years",
  months: MONTH_CHOICES,
  first: { plates: weekdayPlates, className: styles["first"]! },
  plates: datePlates,
  datePlates: calendarPlates,
  /* Nanakshahi 558 began in 2026. */
  yearBounds: yearBoundsAround(558),
  callLines: 3 * VARIANTS.length,
};

export const renderNanakshahiDatesAcrossYearsTemplate = anniversaryTemplate({
  ...markup,
  label: "Nanakshahi Dates Across Years",
  yearLabel: "First Nanakshahi year",
  customId: CUSTOM_PRESET_ID,
  presets: ANNIVERSARY_PRESETS,
  readArgs,
  matchPreset,
  view: { ...view, platesOf },
  note: "A leap day moves to the last day of the month in a year without it, so less than a whole year has passed.",
  chart: {
    html: (id) =>
      html`<div class="${styles["week"]!}" data-gate="grid">${dayGrid({
        part: id("week"),
        ...WEEK,
        columns: 7,
        columnLabels: Array.from({ length: 7 }, () => "–"),
        rows: BLANK_ROWS,
        legend: [
          ["chosen", MARK_WORDS.chosen],
          ["marked", MARK_WORDS.marked],
        ],
        stack: true,
      })}</div>`,
    key: html``,
  },
  linksOf,
});

export const mountNanakshahiDatesAcrossYears = anniversaryMount({
  ...markup,
  load: loadNanakshahiLib,
  tool: {
    isSeeded,
    readArgs,
    permalinkOf,
    presetState,
    matchPreset,
    yearsFacts,
    laterFacts,
  },
  view: { ...view, platesOf },
  summaryOf,
  linksOf,
  chart: {
    paint: (el, facts, lib) =>
      paintDayGrid(el, {
        ...WEEK,
        columnLabels: weekColumns(lib),
        rows: facts === null ? BLANK_ROWS : weekRows(lib, facts),
      }),
  },
});
