/**
 * The Eight-Year Windu, mountable on its tool page and in the chat rail.
 *
 * The reader picks a Javanese year (typed, a preset, the slider, a windu step or a row of the
 * month lengths) and sees the eight years of its windu. Both counts are always on the plates and
 * the grid; the count chips choose only which one the months are read in.
 *
 * Every date is a library call (`eight-year-windu.ts` reads them, `-view.ts` writes them), and a
 * year is read once and kept. A drag of the slider draws once a frame, the newest year only, and
 * the status sentence is written when the drag ends. Refused text is NO SIGNAL in the plates.
 */
import { findWidget, idScope, setHtml, srOnly } from "~/widgets/builders";
import { paintDayGrid } from "~/widgets/families/calendrical/day-grid";
import { paintSignalPlates } from "~/widgets/families/holiday/signal-plates";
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
import { lengthsOf, monthsOf, yearButtonId } from "./eight-year-windu-lengths";
import {
  factsLine,
  gridOptions,
  platesOf,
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
  const lengths = el("lengths");
  const id = idScope(widgetEl.dataset["scope"] ?? "");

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
    paintSignalPlates(el("plates"), platesOf(facts));
    setHtml(el("facts"), factsLine(facts));
    // The picture is drawn whole, so a focused year button is found again by its id.
    const focused = lengths.contains(document.activeElement)
      ? document.activeElement!.id
      : "";
    setHtml(lengths, lengthsOf(facts, state.kurup, id));
    if (focused !== "") document.getElementById(focused)?.focus();
    setHtml(el("table"), monthsOf(facts, state.kurup));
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

  // A year's button in the picture opens another year of the same windu.
  lengths.addEventListener(
    "click",
    (e) => {
      const pressed = (e.target as Element).closest("button")?.id;
      const reading = facts.years.find(
        (_, i) => id(yearButtonId(i + 1)) === pressed,
      );
      if (reading !== undefined && reading.year !== facts.year) {
        goTo(reading.year);
      }
    },
    { signal },
  );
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
