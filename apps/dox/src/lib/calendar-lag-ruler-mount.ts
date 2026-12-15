/**
 * The Calendar Lag Ruler, mountable on its tool page and in the chat rail.
 *
 * The reader picks a year (typed, or dragged on a slider over four thousand years). For each
 * calendar the tool reads how many days it sits from ISO on 1 January of that year and which ISO
 * days its lag changes on. Lanes draw every run of one lag across the window, and a page per
 * calendar lists the steps. Every number and day on screen is a library call; the widget computes
 * no date and no lag (`calendar-lag-ruler.ts` and `-scan.ts` read them, `-view.ts` writes them).
 *
 * `renderCalendarLagRulerTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`. The scan runs once per calendar and never again: a new year
 * only moves the cursor and the plates, so nothing changes size while the reader drags.
 */
import {
  findWidget,
  html,
  idScope,
  section,
  setHtml,
  srOnly,
  widget,
  wireDisclosure,
  type SafeHtml,
} from "~/widgets/builders";
import {
  centerCurrentRows,
  lanesPager,
  paintLanesPager,
  wireLanesPager,
  wireStepsPages,
} from "~/widgets/families/calendrical/lanes-pager";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import {
  callsFrame,
  callsSection,
} from "~/widgets/families/yearly/calls-frame";
import {
  wireYearControl,
  yearControl,
} from "~/widgets/families/yearly/year-control";
import { grow } from "~/widgets/primitives/grow/grow";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import styles from "~/widgets/tools/calendar-lag-ruler.module.css";
import {
  CUSTOM_PRESET_ID,
  LAG_PRESETS,
  MAX_CALL_LINES,
  WINDOW_SPAN,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  yearFacts,
  type CalendarLagRulerArgs,
  type LagState,
} from "./calendar-lag-ruler";
import {
  lagLanes,
  lagPages,
  lagPlates,
  plateGhosts,
  sentenceOf,
  type LagView,
} from "./calendar-lag-ruler-view";
import { scanLag, type LagScan } from "./calendar-lag-scan";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { GREGORY_MONTH_CALENDARS } from "./calendrical-calendars";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { printCalls } from "./calendrical-text";
import type { MountFn } from "./widget-mount";
import { readersYear, sliderRange, yearNumber } from "./year-input";
import { createSlicer } from "./yield-to-main";

export type { CalendarLagRulerArgs } from "./calendar-lag-ruler";

const WIDGET_NAME = "calendar-lag-ruler";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, LAG_PRESETS);

const SCANNING_TEXT = "Reading years…";

const scannedText = (w: { min: number; max: number }): string =>
  `Read every year from ${w.min} to ${w.max}.`;

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

const BLANK_GHOSTS = { julian: [], "revised-julian": [] };

/** The view the page is drawn with before the library: no year, no reading, no scan. */
function blankView(): LagView {
  return {
    window: sliderRange(readersYear(), WINDOW_SPAN),
    year: null,
    facts: null,
    scans: {},
  };
}

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows the
 * reader's own year. The plates, lanes and pages are drawn with no result here, without the
 * library; `mount` draws every result.
 */
export function renderCalendarLagRulerTemplate(
  idPrefix: string,
  args: CalendarLagRulerArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const view = blankView();
  const lanes = lagLanes(view);

  const inputs = section(
    { id: id("input"), heading: "1. A year", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: matchPreset(state),
      options: PRESET_OPTIONS,
    })}${yearControl({
      id,
      label: "Year",
      sliderLabel: "Year slider",
      year: state.year,
      span: WINDOW_SPAN,
    })}</div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. Where the lag changes", level: 3 },
    holidayFrame(
      html`<div class="${styles.plates}" aria-hidden="true">${grow(
        html`<div class="${styles.slot}" id="${id("plates")}">${signalPlates(
          lagPlates(view, null, BLANK_GHOSTS),
        )}</div>`,
        { gate: "hold" },
      )}</div
        ><p class="${styles.scan}" id="${id("scan")}">${SCANNING_TEXT}</p
        >${lanesPager({
          id: id("lanes"),
          label: "Calendars",
          axis: lanes.axis,
          lanes: lanes.lanes,
          pages: lagPages(view),
        })}<p role="status" aria-label="Summary" id="${id("sentence")}">${srOnly("")}</p>`,
      { gate: "frame" },
    ),
  );

  const calls = callsSection(id, styles.slot, MAX_CALL_LINES);

  return widget(
    { name: WIDGET_NAME, label: "Calendar Lag Ruler", scope: idPrefix },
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
): CalendarToolController<LagState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const window = sliderRange(readersYear(), WINDOW_SPAN);
  const ghosts = plateGhosts(lib, window);
  const scans: LagView["scans"] = {};

  let state: LagState = presetState(LAG_PRESETS.at(-1)!);

  const yearInput = wireYearControl(
    widgetEl,
    el,
    signal,
    (year) => {
      state.year = year;
      draw();
    },
    WINDOW_SPAN,
  );
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });
  wireLanesPager(widgetEl, signal);

  function viewOf(): LagView {
    const typed = yearNumber(state.year);
    const year = Number.isInteger(typed) ? typed : null;
    return {
      window,
      year,
      facts: year === null ? null : yearFacts(lib, year),
      scans,
    };
  }

  function draw(): void {
    presetEl.value = matchPreset(state);
    const view = viewOf();
    setHtml(el("plates"), signalPlates(lagPlates(view, lib, ghosts)));
    paintLanesPager(widgetEl, { ...lagLanes(view), pages: lagPages(view) });
    setHtml(el("sentence"), srOnly(sentenceOf(view)));
    setHtml(
      el("calls-slot"),
      callsFrame(printCalls(view.facts?.calls ?? []), MAX_CALL_LINES),
    );
    // Measured after the last write, so a step lays the page out once.
    centerCurrentRows(widgetEl);
  }

  function apply(next: LagState): void {
    state = next;
    yearInput.set(state.year);
    draw();
  }

  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target !== presetEl) return;
      const chosen = LAG_PRESETS.find((p) => p.id === presetEl.value);
      if (chosen) apply(presetState(chosen));
    },
    { signal },
  );
  wireStepsPages(widgetEl, signal);

  /** Reads every year of the window for each calendar in turn, once, drawing after each. */
  async function scanAll(): Promise<void> {
    const slicer = createSlicer();
    for (const id of GREGORY_MONTH_CALENDARS) {
      const scan: LagScan = await scanLag(
        lib,
        id,
        window.min,
        window.max,
        slicer,
        signal,
      );
      if (signal.aborted) return;
      scans[id] = scan;
      draw();
    }
    el("scan").textContent = scannedText(window);
    widgetEl.dataset["state"] = "ready";
  }

  widgetEl.dataset["state"] = "scanning";
  apply(state);
  void scanAll();

  return { readState: () => state, apply };
}

export const mountCalendarLagRuler: MountFn<CalendarLagRulerArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadCalendricalLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
