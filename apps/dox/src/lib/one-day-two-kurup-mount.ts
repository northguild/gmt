/**
 * One Day, Two Kurup, mountable on its tool page and in the chat rail.
 *
 * The reader gives an ISO day (typed, a day arrow, a preset, or a day pressed in the month) and
 * reads it under Asapon and Aboge, in a civil month that carries both counts. The buttons on the
 * month's title row move a month. Every date is a library call (`one-day-two-kurup.ts` reads them,
 * `-view.ts` writes them).
 *
 * A refused date is NO SIGNAL in both plates, with a blank month.
 */
import { setHtml, srOnly } from "~/widgets/builders";
import { paintSignalPlates } from "~/widgets/families/holiday/signal-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { dateGrid } from "~/widgets/primitives/date-grid";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import { findWidget } from "~/widgets/root";
import { wireCalls, type CalendarToolController } from "./calendar-tool-mount";
import { wireDatedControls } from "./dated-day-mount";
import { moveDate } from "./iso-month";
import type { JavaneseLib } from "./javanese-lib";
import { javaneseToolMount } from "./javanese-tool-mount";
import {
  dayOf,
  isSeeded,
  matchPreset,
  monthOf,
  permalinkOf,
  presetDate,
  readArgs,
  type TwoKurupArgs,
  type TwoKurupState,
} from "./one-day-two-kurup";
import { CALL_LINES, WIDGET_NAME } from "./one-day-two-kurup-template";
import {
  calendarOf,
  monthsOf,
  platesOf,
  sharedOf,
  summaryOf,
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
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const monthEl = el("month");
  const monthButtons = [
    { button: el("back"), by: -1 },
    { button: el("forward"), by: 1 },
  ] as const;
  let state: TwoKurupState = { date: today };

  wireCalls(widgetEl, signal);
  const paintControls = wireDatedControls(widgetEl, presetEl, signal, today, {
    step: (date, days) => moveDate(lib.calendar, date, { days }),
    matchPreset,
    presetDate,
    apply,
  });
  const grid = dateGrid(monthEl, {
    signal,
    move: (iso, by) => moveDate(lib.calendar, iso, by),
    onSelect: (date) => apply({ date }),
  });
  const monthAway = (months: -1 | 1): string =>
    moveDate(lib.calendar, state.date, { months });

  function draw(): void {
    const { date } = state;
    paintControls(date);
    const facts = dayOf(lib, date);
    const plates = platesOf(facts);
    paintSignalPlates(el("plates"), plates);
    setHtml(el("shared"), sharedOf(facts));
    // A day of the month on screen is only selected; another month is read and drawn.
    if (!grid.select(date)) {
      const month = monthOf(lib, date);
      el("title").textContent = month?.title ?? "Month";
      setHtml(el("spans"), monthsOf(lib, month));
      setHtml(monthEl, calendarOf(lib, month, date));
    }
    for (const { button, by } of monthButtons) {
      button.setAttribute("aria-disabled", String(monthAway(by) === ""));
    }
    setHtml(el("sentence"), srOnly(summaryOf(facts)));
    setHtml(el("calls-slot"), callsFrame(facts.calls, CALL_LINES));
  }

  function apply(next: TwoKurupState): void {
    state = next;
    draw();
  }

  for (const { button, by } of monthButtons) {
    button.addEventListener(
      "click",
      () => {
        const date = monthAway(by);
        if (date !== "") apply({ date });
      },
      { signal },
    );
  }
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
