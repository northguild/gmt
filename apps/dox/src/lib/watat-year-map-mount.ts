/**
 * Watat Year Map, mountable on its tool page and in the chat rail.
 *
 * The reader picks the first year of a window and a year in it. The tool draws 190 years as ten
 * rows of 19, marks the years with the extra month and the extra day, counts each kind and shows
 * the chosen year's months. Every class, count and date is a library call; the widget computes
 * none (`watat-year-map.ts` reads them, `watat-year-map-view.ts` writes them).
 *
 * `renderWatatYearMapTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`. The window is read in slices under a scan controller that is
 * chained to the mount's signal, and a year is read once for the life of the mount.
 */
import { onwardLinks } from "./onward-links";
import { BURMESE_RANGE } from "~/data/calendar-ranges";
import {
  paintDayGrid,
  wireDayGrid,
} from "~/widgets/families/calendrical/day-grid";
import {
  paintLanesPager,
  wireLanesPager,
  lanesPager,
} from "~/widgets/families/calendrical/lanes-pager";
import {
  SCANNING_TEXT,
  scanLine,
  scannedText,
} from "~/widgets/families/calendrical/scan-lanes";
import { calendarYearCells } from "~/widgets/families/calendrical/year-cells";
import {
  field,
  findWidget,
  html,
  idScope,
  section,
  setHtml,
  srOnly,
  textInput,
  widget,
  wireDisclosure,
  type SafeHtml,
} from "~/widgets/builders";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import {
  paintSignalPlates,
  signalPlates,
} from "~/widgets/families/holiday/signal-plates";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import styles from "~/widgets/tools/watat-year-map.module.css";
import {
  lunarYearBoundsAround,
  lunarYearBoundsAroundTyped,
} from "./lunar-year-bounds";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { lunarRow } from "./lunar-calendars";
import {
  CUSTOM_PRESET_ID,
  TODAY_PRESET,
  WATAT_PRESETS,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  todayState,
  type WatatState,
  type WatatYearMapArgs,
} from "./watat-year-map-state";
import {
  MAX_CALL_LINES,
  ROW_COUNT,
  ROW_WIDTH,
  callsOfYear,
  rowAligned,
  rowStart,
  watatWindow,
  watatYear,
  type WatatCell,
  type WatatWindow,
  type WatatYearFacts,
} from "./watat-year-map";
import {
  GRID_UNIT,
  gridLabel,
  gridRows,
  linksOf,
  rangeLine,
  sentenceOf,
  sinceLine,
  watatPlates,
  yearGrid,
  yearLanes,
  yearPages,
} from "./watat-year-map-view";
import type { MountFn } from "./widget-mount";
import { createSlicer } from "./yield-to-main";
import { yearNumber } from "./year-input";

export type { WatatYearMapArgs } from "./watat-year-map-state";

const WIDGET_NAME = "watat-year-map";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, [
  TODAY_PRESET,
  ...WATAT_PRESETS,
]);

/** The year control's ends before the library has said which year is today's: around the first preset. */
const FIRST_BOUNDS = rowAligned(
  lunarYearBoundsAround(BURMESE_RANGE, WATAT_PRESETS[0]!.firstYear),
);

/** Where the rule changes: the first year of the rows that are drawn past the divider. */
const SINCE_YEAR = lunarRow("burmese").since!.year;

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows
 * the first preset. The plates and the grid are drawn with no window here, without the library;
 * `mount` draws every result.
 */
export function renderWatatYearMapTemplate(
  idPrefix: string,
  args: WatatYearMapArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const lanes = yearLanes(null);

  const inputs = section(
    { id: id("input"), heading: "1. A window of years", level: 3 },
    html`<div class="${styles.controls}">${calendarYearCells({
      id,
      cellClass: styles.wide,
      preset: matchPreset(state, null),
      options: PRESET_OPTIONS,
      year: state.firstYear,
      label: "First year of the window (ME)",
      bounds: FIRST_BOUNDS,
      step: ROW_WIDTH,
    })}${field({
      id: id("chosen"),
      label: "Chosen year (ME)",
      control: ({ id: cid }) =>
        textInput({
          id: cid,
          value: state.chosen,
          inputMode: "numeric",
          autocomplete: "off",
          spellcheck: false,
        }),
    })}</div>`,
  );

  const reading = section(
    {
      id: id("reading"),
      heading: "2. Which years have the extra month",
      level: 3,
    },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(watatPlates(null, true)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}${scanLine(id("scan"))}<p class="${styles.line}" id="${id("since")}">${sinceLine(null)}</p><p class="${styles.line}" id="${id("range")}">${rangeLine(null, null)}</p>${yearGrid(
        id("grid"),
        null,
        null,
        SINCE_YEAR,
      )}${lanesPager({
        id: id("lanes"),
        label: "The chosen year",
        hideLone: true,
        axis: lanes.axis,
        lanes: lanes.lanes,
        pages: yearPages(null),
      })}<div id="${id("links")}">${linksOf()}</div>`,
      { gate: "frame" },
    ),
  );

  const calls = toolFooter({
    id,
    slotClass: styles.slot,
    maxCallLines: MAX_CALL_LINES,
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    { name: WIDGET_NAME, label: "Watat Year Map", scope: idPrefix },
    html`${inputs}${reading}${calls}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function setupWidget(
  root: HTMLElement,
  lib: CalendricalLib,
  signal: AbortSignal,
): CalendarToolController<WatatState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const chosenEl = el<HTMLInputElement>("chosen");
  const gridEl = el("grid");

  const today = todayState(lib);
  let state: WatatState = today ?? presetState(WATAT_PRESETS[0]!);
  let window: WatatWindow | null = null;
  let reading = true;
  let scan: AbortController | null = null;
  // The years already read, kept across windows for the life of the mount.
  const known = new Map<number, WatatCell>();

  const yearInput = wireYearControl(
    widgetEl,
    el,
    signal,
    (year) => {
      state.firstYear = year;
      moveWindow();
    },
    {
      bounds: rowAligned(
        lunarYearBoundsAroundTyped(
          BURMESE_RANGE,
          state.firstYear,
          FIRST_BOUNDS.min,
        ),
      ),
    },
  );
  wireLanesPager(widgetEl, signal);
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  // A press on a year of the grid chooses it. The typed field is the keyboard path.
  const thin = wireDayGrid(gridEl, signal, (row, column) => {
    const cell = window?.rows[row]?.[column];
    if (cell === undefined) return;
    state.chosen = String(cell.year);
    chosenEl.value = state.chosen;
    draw();
  });

  function draw(): void {
    presetEl.value = matchPreset(state, today);
    const chosen = yearNumber(state.chosen);
    const facts: WatatYearFacts = watatYear(lib, chosen);
    const lanes = yearLanes(facts);
    paintSignalPlates(el("plates"), watatPlates(window, reading));
    setHtml(el("since"), sinceLine(window));
    setHtml(el("range"), rangeLine(window, facts));
    paintDayGrid(gridEl, {
      label: gridLabel(window),
      rows: gridRows(
        window,
        Number.isInteger(chosen) ? chosen : null,
        SINCE_YEAR,
      ),
      unit: GRID_UNIT,
    });
    thin();
    paintLanesPager(widgetEl, {
      lanes: lanes.lanes,
      axis: lanes.axis,
      pages: yearPages(facts),
    });
    setHtml(
      el("calls-slot"),
      callsFrame(callsOfYear(facts).join("\n"), MAX_CALL_LINES),
    );
    setHtml(el("sentence"), srOnly(reading ? "" : sentenceOf(window, facts)));
  }

  /** Reads the window the first year names, in slices; a newer window stops this one. */
  async function readWindow(): Promise<void> {
    scan?.abort();
    const control = new AbortController();
    scan = control;
    const stop = AbortSignal.any([signal, control.signal]);
    const first = yearNumber(state.firstYear);
    reading = true;
    widgetEl.dataset["state"] = "scanning";
    window = null;
    setHtml(el("scan"), html`${SCANNING_TEXT}`);
    draw();
    if (!Number.isInteger(first)) {
      reading = false;
      window = null;
      setHtml(el("scan"), html`${scannedText({ min: first, max: first })}`);
      draw();
      widgetEl.dataset["state"] = "ready";
      return;
    }
    const read = await watatWindow(lib, { firstYear: first }, stop, {
      slicer: createSlicer(),
      known,
    });
    if (read === null) return;
    window = read;
    reading = false;
    const last = read.firstYear + ROW_COUNT * ROW_WIDTH - 1;
    setHtml(
      el("scan"),
      html`${scannedText({ min: read.firstYear, max: last })}`,
    );
    draw();
    widgetEl.dataset["state"] = "ready";
  }

  /** Reads a new window only when the first year names another row. */
  function moveWindow(): void {
    const first = yearNumber(state.firstYear);
    if (
      window !== null &&
      Number.isInteger(first) &&
      rowStart(first) === window.firstYear
    ) {
      draw();
      return;
    }
    void readWindow();
  }

  function apply(next: WatatState): void {
    state = next;
    yearInput.set(state.firstYear);
    chosenEl.value = state.chosen;
    moveWindow();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target !== chosenEl) return;
      state.chosen = chosenEl.value;
      draw();
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target !== presetEl) return;
      const named = WATAT_PRESETS.find((p) => p.id === presetEl.value);
      const next =
        presetEl.value === TODAY_PRESET.id
          ? today
          : named === undefined
            ? null
            : presetState(named);
      if (next !== null) apply(next);
    },
    { signal },
  );
  apply(state);

  return { readState: () => state, apply };
}

export const mountWatatYearMap: MountFn<WatatYearMapArgs> = calendarToolMount({
  widget: WIDGET_NAME,
  load: loadCalendricalLib,
  isSeeded,
  readArgs,
  permalinkOf,
  setup: setupWidget,
});
