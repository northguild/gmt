/**
 * The Eight-Year Windu, mountable on its tool page and in the chat rail.
 *
 * The reader picks a Javanese year (typed, a preset, the slider, a windu step or a lane) and sees
 * the eight years of its windu. Both counts are always on the grid and the plates; the count
 * chips choose only which one the lanes draw.
 *
 * Every date is a library call (`eight-year-windu.ts` reads them, `-view.ts` writes them), and a
 * year is read once and kept. A drag of the slider draws once a frame, the newest year only, and
 * the status sentence is written when the drag ends. Refused text is NO SIGNAL in the plates.
 */
import { findWidget, setHtml, srOnly } from "~/widgets/builders";
import { paintDayGrid } from "~/widgets/families/calendrical/day-grid";
import {
  paintLanesPager,
  wireLanesPager,
} from "~/widgets/families/calendrical/lanes-pager";
import { namePagerPages, showPagerRow } from "~/widgets/builders/pager";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { GmtChips } from "~/widgets/primitives/chips/chips";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  callsOf,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  readYear,
  WINDU_LENGTH,
  winduFacts,
  YEAR_BOUNDS,
  type EightYearWinduArgs,
  type WinduFacts,
  type WinduState,
  type YearReading,
} from "./eight-year-windu";
import { WIDGET_NAME } from "./eight-year-windu-template";
import {
  chartOf,
  gridOptions,
  placeOfRow,
  platesOf,
  platesView,
  rowOf,
  stepNames,
  summaryOf,
} from "./eight-year-windu-view";
import {
  wireCalls,
  wirePresetChange,
  type CalendarToolController,
} from "./calendar-tool-mount";
import type { JavaneseLib } from "./javanese-lib";
import { KURUPS, readersJavaneseYear } from "./javanese-reader";
import { javaneseToolMount } from "./javanese-tool-mount";
import { afterFrames } from "./slides/frames";
import type { MountFn } from "./widget-mount";
import { readersDate } from "./year-input";

export type { EightYearWinduArgs } from "./eight-year-windu";
export { renderEightYearWinduTemplate } from "./eight-year-windu-template";

function setupWidget(
  root: HTMLElement,
  lib: JavaneseLib,
  signal: AbortSignal,
  today: string,
): CalendarToolController<WinduState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const kurupEl = el("kurup").querySelector<GmtChips>("gmt-chips")!;
  const previous = el<HTMLButtonElement>("previous");
  const next = el<HTMLButtonElement>("next");
  const chart = el("chart");

  const own = readersJavaneseYear(lib, today);
  const ownYear = own === null ? "" : String(own);

  const readings = new Map<number, YearReading>();
  const read = (year: number): YearReading => {
    let reading = readings.get(year);
    if (reading === undefined) {
      reading = readYear(lib, year);
      readings.set(year, reading);
    }
    return reading;
  };

  let state: WinduState = { year: ownYear, kurup: "asapon" };
  let facts: WinduFacts = winduFacts(ownYear, read);
  let pending = false;

  wireCalls(widgetEl, signal);
  const years = wireYearControl(
    widgetEl,
    el,
    signal,
    (text, fromSlider) => {
      state = { ...state, year: text };
      if (!fromSlider) {
        draw(true);
      } else if (!pending) {
        pending = true;
        afterFrames(
          window,
          1,
          () => {
            pending = false;
            draw(false);
          },
          signal,
        );
      }
    },
    { bounds: YEAR_BOUNDS },
  );

  /** Draws the state. `announce` is false while the slider is dragged. */
  function draw(announce: boolean): void {
    const text = state.year ?? ownYear;
    facts = winduFacts(text, read);
    presetEl.value = matchPreset({ ...state, year: text }, own);
    kurupEl.value = state.kurup;
    if (el<HTMLInputElement>("year").value !== text) years.set(text);
    paintDayGrid(widgetEl, gridOptions(facts));
    platesView.paint(el("plates"), platesOf(facts));
    const content = chartOf(facts, state.kurup);
    paintLanesPager(chart, content);
    namePagerPages(chart, content.pages);
    if (facts.place !== null) showPagerRow(chart, rowOf(facts.place));
    const names = stepNames(facts);
    previous.setAttribute("aria-label", names.previous);
    next.setAttribute("aria-label", names.next);
    previous.disabled = next.disabled = facts.year === null;
    if (announce) setHtml(el("sentence"), srOnly(summaryOf(facts)));
    setHtml(el("calls-slot"), callsFrame(callsOf(facts, state.kurup), 3));
  }

  function apply(nextState: WinduState): void {
    state = { ...nextState, year: nextState.year ?? ownYear };
    draw(true);
  }

  const goTo = (year: number): void => apply({ ...state, year: String(year) });

  // A lane, a dot or a page step opens another year of the same windu.
  wireLanesPager(chart, signal, {
    onRow: (row) => {
      const reading = facts.years[placeOfRow(row) - 1];
      if (reading !== undefined && reading.year !== facts.year) {
        goTo(reading.year);
      }
    },
  });
  previous.addEventListener(
    "click",
    () => facts.year !== null && goTo(facts.year - WINDU_LENGTH),
    { signal },
  );
  next.addEventListener(
    "click",
    () => facts.year !== null && goTo(facts.year + WINDU_LENGTH),
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === kurupEl) {
        const kurup = KURUPS.find((k) => k === kurupEl.value);
        if (kurup !== undefined) apply({ ...state, kurup });
      } else if (e.target === el("year-slider").closest("gmt-range")) {
        draw(true);
      }
    },
    { signal },
  );
  wirePresetChange(widgetEl, presetEl, presetState, apply, signal);
  apply(state);

  return { readState: () => state, apply };
}

/** The mount, with the reader's day supplied: tests pass a fixed one so none reads the clock. */
export function createEightYearWinduMount(
  today: () => string,
): MountFn<EightYearWinduArgs> {
  return javaneseToolMount(today, {
    widget: WIDGET_NAME,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
}

export const mountEightYearWindu = createEightYearWinduMount(readersDate);
