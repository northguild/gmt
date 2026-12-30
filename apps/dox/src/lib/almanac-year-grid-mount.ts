/**
 * Almanac Year Grid, mountable on its tool page and in the chat rail.
 *
 * The reader chooses a calendar and drags the year: one row for each month, one cell for each
 * printed number, the skipped ones hatched and the doubled ones ringed. A cell, or the month
 * select and the number slider, chooses a number, and the plates give its date or dates. Every
 * date and number is a library call (`almanac-year-grid.ts` reads the year, `-view.ts` writes it).
 *
 * `renderAlmanacYearGridTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids.
 */
import { onwardLinks } from "./onward-links";
import {
  dayGrid,
  paintDayGrid,
  wireDayGrid,
} from "~/widgets/families/calendrical/day-grid";
import {
  html,
  idScope,
  section,
  setHtml,
  srOnly,
  toolLinks,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { heldText, paintHeldText } from "~/widgets/families/holiday/held-text";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import {
  paintSignalPlates,
  signalPlates,
} from "~/widgets/families/holiday/signal-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import styles from "~/widgets/tools/almanac-year-grid.module.css";
import {
  MAX_CALL_LINES,
  gridFacts,
  type YearGridCache,
  type YearGridInput,
} from "./almanac-year-grid";
import { printedMonthFields, wirePrintedMonth } from "./printed-month-controls";
import {
  YEAR_GRID_PRESETS,
  isSeeded,
  permalinkOf,
  readArgs,
  type AlmanacYearGridArgs,
} from "./almanac-year-grid-state";
import {
  LEGEND,
  PLACE_SIZERS,
  TOTALS_SIZERS,
  cellPlates,
  gridLabel,
  gridRows,
  monthHref,
  placeOf,
  sentenceOf,
  totalsOf,
  valueTextOf,
} from "./almanac-year-grid-view";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { calendricalRow } from "./calendrical-calendars";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { printCalls } from "./calendrical-text";
import { LAST_NUMBER } from "./printed-days";
import type { MountFn } from "./widget-mount";
import { setToolLink } from "./widget-ui";
import { openingNote } from "~/data/almanac-year-grid-presets";

export type { AlmanacYearGridArgs } from "./almanac-year-grid-state";

const WIDGET_NAME = "almanac-year-grid";

const labelOf = (state: YearGridInput): string =>
  calendricalRow(state.calendar).label;

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows
 * the first preset. Nothing is read here: `mount` draws every result.
 */
export function renderAlmanacYearGridTemplate(
  idPrefix: string,
  args: AlmanacYearGridArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);

  const inputs = section(
    { id: id("input"), heading: "1. A lunar year", level: 3 },
    printedMonthFields({
      id,
      classes: { controls: styles.controls, wide: styles.wide },
      presets: YEAR_GRID_PRESETS,
      note: openingNote,
      state,
      day: { label: "Printed day number", max: LAST_NUMBER },
    }),
  );

  const reading = section(
    { id: id("reading"), heading: "2. Months and numbers", level: 3 },
    holidayFrame(
      html`<div data-gate="hold">${dayGrid({
        part: id("grid"),
        label: gridLabel(null, labelOf(state)),
        columns: LAST_NUMBER,
        rows: gridRows(null),
        legend: LEGEND,
        unit: "number",
        anchors: [1, 10, 20, 30],
      })}</div>${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(cellPlates(null)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<div id="${id("totals")}">${heldText({
        text: "",
        state: "ok",
        sizers: TOTALS_SIZERS,
        label: "The year's totals",
        gate: "hold",
      })}</div><div id="${id("place")}">${heldText({
        text: "",
        state: "ok",
        sizers: PLACE_SIZERS,
        label: "The year's place",
        gate: "hold",
      })}</div><div id="${id("links")}">${toolLinks({
        label: "Open another tool",
        links: [{ text: "Open the chosen month in Skipped and Repeated Days" }],
      })}</div>`,
      { gate: "frame" },
    ),
  );

  return widget(
    { name: WIDGET_NAME, label: "Almanac Year Grid", scope: idPrefix },
    html`${inputs}${reading}${toolFooter({ id, slotClass: styles.slot, maxCallLines: MAX_CALL_LINES, callsLabel: "Every call behind the chosen cell", links: onwardLinks(WIDGET_NAME) })}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function setupWidget(
  root: HTMLElement,
  lib: CalendricalLib,
  signal: AbortSignal,
): CalendarToolController<YearGridInput> {
  const controls = wirePrintedMonth(root, {
    widget: WIDGET_NAME,
    signal,
    presets: YEAR_GRID_PRESETS,
    dayMax: () => LAST_NUMBER,
    draw,
  });
  const { el, daySlider } = controls;
  const gridEl = el("grid");
  /** The years read, kept while the widget lives. */
  const cache: YearGridCache = new Map();
  /** The month codes the grid's rows and the select show. */
  let codes: readonly string[] = [];

  function draw(state: YearGridInput): void {
    const asked = state.month;
    const facts = gridFacts(lib, state, cache);
    if (facts.kind === "ok") {
      state.month = facts.month.code;
      codes = facts.grid.months.map((m) => m.code);
      controls.offerMonths(codes);
      daySlider.formatValue = () => valueTextOf(facts);
      daySlider.value = facts.number;
    }
    paintDayGrid(gridEl, {
      label: gridLabel(facts, labelOf(state)),
      rows: gridRows(facts),
      unit: "number",
    });
    thin();
    paintSignalPlates(el("plates"), cellPlates(facts));
    const totals = totalsOf(facts, asked);
    paintHeldText(el("totals"), totals.text, totals.state);
    paintHeldText(el("place"), placeOf(facts), "ok");
    setToolLink(
      el("links").querySelector("a"),
      monthHref(facts, state.calendar),
    );
    setHtml(
      el("calls-slot"),
      callsFrame(
        printCalls(facts.kind === "ok" ? [...facts.calls] : []),
        MAX_CALL_LINES,
      ),
    );
    setHtml(el("sentence"), srOnly(sentenceOf(facts, asked)));
  }

  const thin = wireDayGrid(gridEl, signal, (row, column) => {
    const code = codes[row];
    if (code === undefined) return;
    controls.state().month = code;
    controls.state().day = String(column + 1);
    controls.redraw();
  });

  controls.apply(controls.state());

  return { readState: controls.state, apply: controls.apply };
}

export const mountAlmanacYearGrid: MountFn<AlmanacYearGridArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadCalendricalLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
