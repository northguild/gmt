/**
 * Lent Window Across Years, mountable on its tool page and in the chat rail.
 *
 * The reader picks two lunar dates and a first year. The tool reads the window between them in
 * eight years, draws each year as a lane on one axis of ISO months with the extra month marked,
 * and shows the length, the months and whether adding them lands on the end. Every date, count and
 * month code is a library call; the widget computes none (`lent-window.ts` reads them,
 * `lent-window-view.ts` writes them).
 *
 * `renderLentWindowTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`. The years are read in slices under a scan controller chained
 * to the mount's signal; the lanes are written again for each reading and wired under their own.
 */
import { BURMESE_RANGE } from "~/data/burmese-calendar";
import {
  findWidget,
  html,
  selectOptions,
  setHtml,
  srOnly,
  wireDisclosure,
} from "~/widgets/builders";
import { wireLanesPager } from "~/widgets/families/calendrical/lanes-pager";
import {
  SCANNING_TEXT,
  scannedText,
} from "~/widgets/families/calendrical/scan-lanes";
import { paintSignalPlates } from "~/widgets/families/holiday/signal-plates";
import { monthCodeOptions } from "~/widgets/families/yearly/calendar-fields";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import { type GmtRange } from "~/widgets/primitives/range/range";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import { lunarYearBoundsAroundTyped } from "./lunar-year-bounds";
import {
  FIRST_BOUNDS,
  WIDGET_NAME,
  chosenEnds,
  inWindow,
  lanesMarkup,
} from "./lent-window-template";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { printCalls } from "./calendrical-text";
import {
  MAX_CALL_LINES,
  YEAR_COUNT,
  lentWindow,
  type LentFacts,
} from "./lent-window";
import {
  LENT_PRESETS,
  inputOf,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type LentState,
  type LentWindowArgs,
} from "./lent-window-state";
import { rowOfYear, sentenceOf, windowPlates } from "./lent-window-view";
import { calendricalReader } from "./lunar-reader";
import type { MountFn } from "./widget-mount";
import { createSlicer } from "./yield-to-main";
import { yearNumber } from "./year-input";

export type { LentWindowArgs } from "./lent-window-state";

export { renderLentWindowTemplate } from "./lent-window-template";

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function setupWidget(
  root: HTMLElement,
  lib: CalendricalLib,
  signal: AbortSignal,
): CalendarToolController<LentState> {
  const { el: widgetEl, part: el, id } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const startMonthEl = el<HTMLSelectElement>("start-month");
  const startDayEl = el<HTMLInputElement>("start-day");
  const endMonthEl = el<HTMLSelectElement>("end-month");
  const endDayEl = el<HTMLInputElement>("end-day");
  const chosenEl = el("chosen").closest<GmtRange>("gmt-range")!;
  const slot = el("lanes-slot");
  const reader = calendricalReader("burmese", lib.adapters.burmese, lib.plain);

  let state: LentState = presetState(LENT_PRESETS[0]!);
  let facts: LentFacts | null = null;
  let reading = true;
  let scan: AbortController | null = null;
  let lanes: AbortController | null = null;
  /** The month codes the selects offer: those of the fullest year read. */
  let codes: readonly string[] = [];

  const yearInput = wireYearControl(
    widgetEl,
    el,
    signal,
    (year) => {
      state.firstYear = year;
      state.chosen = String(inWindow(state));
      void readWindow();
    },
    {
      bounds: lunarYearBoundsAroundTyped(
        BURMESE_RANGE,
        state.firstYear,
        FIRST_BOUNDS.min,
      ),
    },
  );
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  /** Offers the months of the fullest year the window holds, with the typed codes kept. */
  function refreshMonths(): void {
    if (facts?.kind === "ready") {
      const fullest = facts.years
        .map((y) => reader.months(y.year, []).map((m) => m.code))
        .reduce((a, b) => (b.length > a.length ? b : a), [] as string[]);
      if (fullest.length > 0) codes = fullest;
    }
    setHtml(
      startMonthEl,
      selectOptions(
        monthCodeOptions(codes, state.startMonth),
        state.startMonth,
      ),
    );
    setHtml(
      endMonthEl,
      selectOptions(monthCodeOptions(codes, state.endMonth), state.endMonth),
    );
  }

  /** The year whose page is shown, from the pager's own `data-shown`. */
  const shownYear = (): number | null => {
    const row = slot.querySelector<HTMLElement>("[data-pager-page][data-shown]")
      ?.dataset["pagerRow"];
    const year =
      facts?.kind === "ready"
        ? facts.years.find((y) => rowOfYear(y.year) === row)
        : undefined;
    return year?.year ?? null;
  };

  /** Writes the lanes and pages for the reading, wires them and opens the chosen year's page. */
  function drawLanes(): void {
    const previous = lanes;
    const control = new AbortController();
    lanes = control;
    const stop = AbortSignal.any([signal, control.signal]);
    // The redraw replaces every control in the slot: keep a reader's place on the pager.
    const held = slot.contains(document.activeElement)
      ? (document.activeElement as HTMLElement)
      : null;
    const place =
      held?.dataset["pagerStep"] !== undefined
        ? `[data-pager-step="${held.dataset["pagerStep"]}"]`
        : held?.dataset["dot"] !== undefined
          ? `[data-dot="${held.dataset["dot"]}"]`
          : null;
    setHtml(slot, lanesMarkup(id, state, facts));
    // The old wiring lets go after its pager has left the page: its teardown resets every page,
    // and on a pager still in the page each reset forces a layout, which a slider drag pays on
    // every step.
    previous?.abort();
    wireLanesPager(slot, stop);
    if (place !== null) slot.querySelector<HTMLElement>(place)?.focus();
    const watch = new MutationObserver(() => {
      const year = shownYear();
      if (year !== null && year !== inWindow(state)) {
        state.chosen = String(year);
        chosenEl.value = year;
        draw();
      }
    });
    watch.observe(slot, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-shown"],
    });
    stop.addEventListener("abort", () => watch.disconnect(), { once: true });
    openChosen();
  }

  /** Opens the page of the chosen year, as a press on its lane does. */
  function openChosen(): void {
    const row = rowOfYear(inWindow(state));
    if (shownYear() === inWindow(state)) return;
    slot.querySelector<HTMLElement>(`[data-row="${row}"]`)?.click();
  }

  function draw(): void {
    presetEl.value = matchPreset(state);
    const chosen = inWindow(state);
    paintSignalPlates(el("plates"), windowPlates(facts, reading));
    const year =
      facts?.kind === "ready"
        ? facts.years.find((y) => y.year === chosen)
        : undefined;
    setHtml(
      el("calls-slot"),
      callsFrame(printCalls(year?.calls ?? []), MAX_CALL_LINES),
    );
    setHtml(el("sentence"), srOnly(reading ? "" : sentenceOf(facts, chosen)));
  }

  /** Moves the chosen-year slider to the window of the state. */
  function fitChosen(): void {
    const ends = chosenEnds(state.firstYear);
    chosenEl.min = ends.min;
    chosenEl.max = ends.max;
    chosenEl.ends = [String(ends.min), String(ends.max)];
    chosenEl.formatValue = String;
    chosenEl.value = inWindow(state);
  }

  /** Reads the eight years the state names, in slices; a newer reading stops this one. */
  async function readWindow(): Promise<void> {
    scan?.abort();
    const control = new AbortController();
    scan = control;
    const stop = AbortSignal.any([signal, control.signal]);
    reading = true;
    widgetEl.dataset["state"] = "scanning";
    facts = null;
    fitChosen();
    setHtml(el("scan"), html`${SCANNING_TEXT}`);
    drawLanes();
    draw();
    const read = await lentWindow(lib, inputOf(state), stop, createSlicer());
    if (read === null) return;
    facts = read;
    reading = false;
    const first = yearNumber(state.firstYear);
    setHtml(
      el("scan"),
      html`${Number.isInteger(first) ? scannedText({ min: first, max: first + YEAR_COUNT - 1 }) : ""}`,
    );
    refreshMonths();
    drawLanes();
    draw();
    widgetEl.dataset["state"] = "ready";
  }

  function apply(next: LentState): void {
    state = next;
    yearInput.set(state.firstYear);
    startDayEl.value = state.startDay;
    endDayEl.value = state.endDay;
    refreshMonths();
    void readWindow();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === chosenEl) {
        state.chosen = String(chosenEl.value);
        openChosen();
        draw();
      } else if (e.target === startDayEl) {
        state.startDay = startDayEl.value;
        void readWindow();
      } else if (e.target === endDayEl) {
        state.endDay = endDayEl.value;
        void readWindow();
      }
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const named = LENT_PRESETS.find((p) => p.id === presetEl.value);
        if (named !== undefined) apply(presetState(named));
      } else if (e.target === startMonthEl) {
        state.startMonth = startMonthEl.value;
        void readWindow();
      } else if (e.target === endMonthEl) {
        state.endMonth = endMonthEl.value;
        void readWindow();
      }
    },
    { signal },
  );
  apply(state);

  return { readState: () => state, apply };
}

export const mountLentWindow: MountFn<LentWindowArgs> = calendarToolMount({
  widget: WIDGET_NAME,
  load: loadCalendricalLib,
  isSeeded,
  readArgs,
  permalinkOf,
  setup: setupWidget,
});
