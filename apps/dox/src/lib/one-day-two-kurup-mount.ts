/**
 * One Day, Two Kurup, mountable on its tool page and in the chat rail.
 *
 * The reader gives an ISO day (typed, a month arrow, a preset or the slider over its civil month)
 * and reads it under Asapon and Aboge, over the days round it. Every date is a library call
 * (`one-day-two-kurup.ts` reads them, `-view.ts` writes them).
 *
 * The status sentence is written when a change is finished, so a drag of the slider is read once.
 * A refused date is NO SIGNAL in both plates, with no window drawn.
 */
import { setHtml, srOnly } from "~/widgets/builders";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import type { CalendarToolController } from "./calendar-tool-mount";
import { datedDayParts } from "./dated-day-mount";
import type { JavaneseLib } from "./javanese-lib";
import { javaneseToolMount } from "./javanese-tool-mount";
import {
  civilMonthOf,
  dayOf,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetDate,
  readArgs,
  windowOf,
  type TwoKurupArgs,
  type TwoKurupState,
} from "./one-day-two-kurup";
import { CALL_LINES, WIDGET_NAME } from "./one-day-two-kurup-template";
import {
  drawingOf,
  platesOf,
  summaryOf,
  twoKurupPlates,
} from "./one-day-two-kurup-view";
import type { MountFn } from "./widget-mount";
import { readersDate } from "./year-input";

export type { TwoKurupArgs } from "./one-day-two-kurup";
export { renderOneDayTwoKurupTemplate } from "./one-day-two-kurup-template";

function setupWidget(
  root: HTMLElement,
  lib: JavaneseLib,
  signal: AbortSignal,
  today: string,
): CalendarToolController<TwoKurupState> {
  const { widgetEl, el, daySlider, chart, wire } = datedDayParts(
    root,
    WIDGET_NAME,
    signal,
    today,
  );
  let state: TwoKurupState = { date: today };
  /** The civil month the slider covers, once a date is read. */
  let month: ReturnType<typeof civilMonthOf> = null;
  const dayAt = (n: number): string =>
    month === null ? "" : lib.calendar.addDate(month.first, { days: n });

  const paintControls = wire({
    step: (date, months) => lib.calendar.addDate(date, { months }),
    matchPreset,
    presetDate,
    apply,
  });

  /** Draws the state; `announce` also writes the sentence a screen reader hears. */
  function draw(announce: boolean): void {
    const { date } = state;
    paintControls(date);
    const facts = dayOf(lib, date);
    paintSlider(date);
    twoKurupPlates.paint(el("plates"), platesOf(facts));
    setHtml(
      chart,
      drawingOf(facts.kind === "ok" ? windowOf(lib, date) : null, facts),
    );
    if (announce) setHtml(el("sentence"), srOnly(summaryOf(facts)));
    setHtml(el("calls-slot"), callsFrame(facts.calls, CALL_LINES));
  }

  /** A refused date leaves the slider on the month it showed. */
  function paintSlider(date: string): void {
    const read = civilMonthOf(lib, date);
    if (read === null) return;
    month = read;
    daySlider.formatValue = dayAt;
    daySlider.max = read.days - 1;
    daySlider.ends = [read.first, dayAt(read.days - 1)];
    daySlider.value = read.place;
  }

  function apply(next: TwoKurupState): void {
    state = next;
    draw(true);
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target !== daySlider) return;
      // Before a date is read the slider has no month, so there is no day to take.
      const date = dayAt(daySlider.value);
      if (!date) return;
      state = { date };
      draw(false);
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === daySlider) draw(true);
    },
    { signal },
  );
  apply(state);

  return { readState: () => state, apply };
}

/** The mount, with the reader's day supplied: tests pass a fixed one so none reads the clock. */
export function createOneDayTwoKurupMount(
  today: () => string,
): MountFn<TwoKurupArgs> {
  return javaneseToolMount(today, {
    widget: WIDGET_NAME,
    isSeeded,
    readArgs: (args: TwoKurupArgs) => readArgs(args, today()),
    permalinkOf,
    setup: setupWidget,
  });
}

export const mountOneDayTwoKurup = createOneDayTwoKurupMount(readersDate);
