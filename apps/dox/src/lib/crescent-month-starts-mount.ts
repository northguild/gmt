/**
 * Crescent Month Starts, mountable on its tool page and in the chat rail.
 *
 * The reader picks a year and the sources to compare. The tool draws the twelve months as lanes,
 * one mark for each start date, with a page of dates for each month. The widget computes no date:
 * `crescent-month-starts.ts` reads them, `crescent-month-starts-view.ts` writes them.
 *
 * A change reads the year again in slices under a scan controller chained to the mount's signal;
 * the last finished drawing stays until the new one is ready, and only the newest finishes.
 */
import { CRESCENT_EXAMPLES } from "~/data/crescent-examples";
import { STARTS_PRESETS } from "~/data/crescent-month-starts-presets";
import {
  findWidget,
  setHtml,
  srOnly,
  wireDisclosure,
} from "~/widgets/builders";
import {
  paintLanesPager,
  wireLanesPager,
} from "~/widgets/families/calendrical/lanes-pager";
import {
  paintCriterionFields,
  paintCriterionProblem,
  wireCriterionFields,
} from "~/widgets/families/crescent/criterion-fields";
import { paintSignalPlates } from "~/widgets/families/holiday/signal-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  calendarToolMount,
  wirePresetChange,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { printCalls } from "./calendrical-text";
import { loadCrescentLib, type CrescentLib } from "./crescent-lib";
import {
  monthStarts,
  OWN_SOURCE_ID,
  SOURCES,
  sourcesOf,
  type StartsFacts,
} from "./crescent-month-starts";
import {
  filled,
  inputOf,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type CrescentMonthStartsArgs,
  type FilledState,
  type StartsState,
} from "./crescent-month-starts-state";
import {
  MAX_CALL_LINES,
  monthCalls,
  startKey,
  startLanes,
  SWITCH_SOURCES,
  WIDGET_NAME,
  YEAR_BOUNDS,
} from "./crescent-month-starts-view";
import { sentenceOf, startPlates } from "./crescent-month-starts-plates";
import type { MountFn } from "./widget-mount";
import { createSlicer } from "./yield-to-main";

export type { CrescentMonthStartsArgs } from "./crescent-month-starts-state";

export { renderCrescentMonthStartsTemplate } from "./crescent-month-starts-view";

function setupWidget(
  root: HTMLElement,
  lib: CrescentLib,
  signal: AbortSignal,
): CalendarToolController<StartsState> {
  const { el: widgetEl, part: el, id } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const chipsEl = widgetEl.querySelector<HTMLElement>("gmt-chips")!;
  const ownEl = el("own-values");
  const slot = el("lanes-slot");

  let state: FilledState = filled(lib, presetState(STARTS_PRESETS[0]!));
  /** The last finished reading, which stays on the page while a newer one is read. */
  let facts: StartsFacts | null = null;
  let scan: AbortController | null = null;

  const yearInput = wireYearControl(
    widgetEl,
    el,
    signal,
    (year) => {
      state.year = year;
      void read();
    },
    { bounds: YEAR_BOUNDS },
  );
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  const drawCalls = (): void =>
    setHtml(
      el("calls-slot"),
      callsFrame(printCalls(monthCalls(facts, state.month)), MAX_CALL_LINES),
    );

  wireLanesPager(slot, signal, {
    onRow: (row) => {
      state.month = row;
      drawCalls();
    },
  });

  /** Opens a month's page, as a press on its lane does. */
  const openMonth = (): void =>
    slot.querySelector<HTMLElement>(`[data-row="${state.month}"]`)?.click();

  function draw(): void {
    if (facts === null) return;
    paintSignalPlates(el("plates"), startPlates(facts));
    paintLanesPager(slot, startLanes(state, facts));
    paintCriterionProblem(ownEl, facts.problem);
    drawCalls();
    setHtml(el("sentence"), srOnly(sentenceOf(facts)));
  }

  /** The controls' own words, which need no reading. */
  function drawControls(): void {
    presetEl.value = matchPreset(state);
    setHtml(el("key"), startKey(state));
    const own = sourcesOf(state.shown).some((s) => s.id === OWN_SOURCE_ID);
    ownEl.toggleAttribute("hidden", !own);
  }

  /** Reads the year the state names, in slices; a newer reading stops this one. */
  async function read(): Promise<void> {
    scan?.abort();
    const control = new AbortController();
    scan = control;
    const stop = AbortSignal.any([signal, control.signal]);
    widgetEl.dataset["state"] = "scanning";
    widgetEl.setAttribute("aria-busy", "true");
    drawControls();
    const next = await monthStarts(lib, inputOf(state), stop, createSlicer());
    if (next === null) return;
    facts = next;
    draw();
    widgetEl.setAttribute("aria-busy", "false");
    widgetEl.dataset["state"] = "ready";
  }

  /** Writes a whole state into the controls and reads it. */
  function apply(next: StartsState): void {
    state = filled(lib, next);
    yearInput.set(state.year);
    for (const box of chipsEl.querySelectorAll("input")) {
      box.checked = state.shown.includes(box.value);
    }
    for (const source of SWITCH_SOURCES) {
      el<HTMLInputElement>(source.id).checked = state.shown.includes(
        source.letter,
      );
    }
    paintCriterionFields(ownEl, CRESCENT_EXAMPLES, state.own);
    openMonth();
    void read();
  }

  /** The letters of every box and switch that is on. */
  const checkedLetters = (): string => {
    const on = new Set(
      [
        ...widgetEl.querySelectorAll<HTMLInputElement>(
          "input[type=checkbox]:checked",
        ),
      ].map((box) => box.value),
    );
    return SOURCES.filter((s) => on.has(s.letter))
      .map((s) => s.letter)
      .join("");
  };

  wirePresetChange(
    widgetEl,
    presetEl,
    (value) => {
      const named = STARTS_PRESETS.find((p) => p.id === value);
      return named && presetState(named);
    },
    apply,
    signal,
  );

  widgetEl.addEventListener(
    "change",
    (e) => {
      const target = e.target as HTMLElement;
      /* The chips report from their host; a switch is its own checkbox. */
      const toggled =
        target === chipsEl ||
        SWITCH_SOURCES.some((s) => target.id === id(s.id));
      if (!toggled) return;
      state.shown = checkedLetters();
      void read();
    },
    { signal },
  );

  wireCriterionFields(
    ownEl,
    () => state.own,
    (own) => {
      state.own = own;
      paintCriterionFields(ownEl, CRESCENT_EXAMPLES, own);
      void read();
    },
    signal,
  );

  apply(state);
  return { readState: () => state, apply };
}

export const mountCrescentMonthStarts: MountFn<CrescentMonthStartsArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadCrescentLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
