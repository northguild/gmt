/**
 * The Printed Bangla Date Check, mountable on its tool page and in the chat rail.
 *
 * The reader gives a Bangla date as a paper prints it and, if it has one, the ISO date beside it.
 * Every date is a library call (`printed-bangla-date-check.ts` reads them, `-view.ts` writes them).
 * The strip keeps its last days when no rule has the day, so nothing moves.
 */
import { MONTH_CHOICES } from "~/data/bangla-calendar";
import { findWidget, setHtml } from "~/widgets/builders";
import {
  paintCalendarFields,
  readCalendarFields,
} from "~/widgets/families/calendrical/calendar-date-fields";
import { isoPlates } from "~/widgets/families/bangla/rule-plates";
import { paintLanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import { loadBanglaLib, type BanglaLib } from "./bangla-lib";
import {
  calendarToolMount,
  wirePresetChange,
  wireResults,
  type CalendarToolController,
} from "./calendar-tool-mount";
import type { IsoDayWindow } from "./iso-day-window";
import {
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  printedFacts,
  readArgs,
  type PrintedBanglaDateCheckArgs,
  type PrintedState,
} from "./printed-bangla-date-check";
import { dateError, WIDGET_NAME } from "./printed-bangla-date-check-template";
import {
  answerLine,
  lanesContent,
  linksOf,
  platesOf,
} from "./printed-bangla-date-check-view";
import type { MountFn } from "./widget-mount";

export type { PrintedBanglaDateCheckArgs } from "./printed-bangla-date-check";
export { renderPrintedBanglaDateCheckTemplate } from "./printed-bangla-date-check-template";

function setupWidget(
  root: HTMLElement,
  lib: BanglaLib,
  signal: AbortSignal,
): CalendarToolController<PrintedState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const dateEl = el<HTMLInputElement>("date");
  const chart = el("chart");

  let state: PrintedState = readArgs({});
  let shownDays: IsoDayWindow | null = null;

  const dayLabel = (iso: string): string =>
    lib.calendar.formatDate(iso, "en", { month: "short", day: "numeric" });

  wireResults(widgetEl, chart, signal);

  function draw(): void {
    presetEl.value = matchPreset(state);
    paintCalendarFields(el, state, MONTH_CHOICES);
    if (dateEl.value !== state.date) dateEl.value = state.date;
    const facts = printedFacts(lib, state, shownDays);
    shownDays = facts.strip?.window ?? shownDays;
    if (facts.refusedDate) dateEl.setAttribute("aria-invalid", "true");
    else dateEl.removeAttribute("aria-invalid");
    setHtml(el("date-error"), dateError(facts.refusedDate));
    isoPlates.paint(el("plates"), platesOf(facts));
    setHtml(el("answer"), answerLine(facts));
    paintLanesPager(chart, lanesContent(facts, dayLabel));
    setHtml(el("links"), linksOf(facts));
    setHtml(el("calls-slot"), callsFrame(facts.calls, 6));
  }

  function apply(next: PrintedState): void {
    state = next;
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === presetEl) return;
      apply({ ...readCalendarFields(el), date: dateEl.value });
    },
    { signal },
  );
  wirePresetChange(widgetEl, presetEl, presetState, apply, signal);
  apply(state);

  return { readState: () => state, apply };
}

export const mountPrintedBanglaDateCheck: MountFn<PrintedBanglaDateCheckArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadBanglaLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
