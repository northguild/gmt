/**
 * Bangla Anniversary Dates, mountable on its tool page and in the chat rail.
 *
 * The reader gives a Bangla month, day and first year and reads its ISO date in eight years under
 * all three rules, then one to four years on. Every date is a library call
 * (`bangla-anniversary-dates.ts` reads them, `-view.ts` and `-lanes.ts` write them).
 *
 * The year slider runs round the year shown; a drag draws once a frame, the newest year only, with
 * the slider's ends still.
 */
import { MONTH_CHOICES } from "~/data/bangla-calendar";
import { findWidget, setHtml, srOnly } from "~/widgets/builders";
import {
  paintCalendarFields,
  readCalendarFields,
} from "~/widgets/families/calendrical/calendar-date-fields";
import { banglaPlates, isoPlates } from "~/widgets/families/bangla/rule-plates";
import { paintLanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import { loadBanglaLib, type BanglaLib } from "./bangla-lib";
import {
  isSeeded,
  laterFacts,
  laterOf,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  yearsFacts,
  type AnniversaryState,
  type BanglaAnniversaryDatesArgs,
} from "./bangla-anniversary-dates";
import { overflowOf } from "./overflow-choices";
import { lanesContent } from "./bangla-anniversary-dates-lanes";
import {
  CALL_LINES,
  WIDGET_NAME,
  yearBounds,
} from "./bangla-anniversary-dates-template";
import {
  landingOf,
  laterPlatesOf,
  linksOf,
  platesOf,
  summaryOf,
} from "./bangla-anniversary-dates-view";
import {
  calendarToolMount,
  wirePresetChange,
  wireResults,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { printCalls } from "./calendrical-text";
import { afterFrames } from "./slides/frames";
import type { MountFn } from "./widget-mount";
import { yearNumber } from "./year-input";

export type { BanglaAnniversaryDatesArgs } from "./bangla-anniversary-dates";
export { renderBanglaAnniversaryDatesTemplate } from "./bangla-anniversary-dates-template";

function setupWidget(
  root: HTMLElement,
  lib: BanglaLib,
  signal: AbortSignal,
): CalendarToolController<AnniversaryState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const laterEl = el<HTMLSelectElement>("later");
  const overflowEl = el<HTMLSelectElement>("overflow");
  const chart = el("chart");

  let state: AnniversaryState = readArgs({});
  let pending = false;

  wireResults(widgetEl, chart, signal);
  const years = wireYearControl(
    widgetEl,
    el,
    signal,
    (year, fromSlider) => {
      state = { ...state, year };
      if (!fromSlider) {
        draw();
      } else if (!pending) {
        pending = true;
        afterFrames(
          window,
          1,
          () => {
            pending = false;
            draw(true);
          },
          signal,
        );
      }
    },
    { bounds: yearBounds(state.year) },
  );

  /** Draws the state. `fromSlider` keeps the year slider's ends still while it is dragged. */
  function draw(fromSlider = false): void {
    presetEl.value = matchPreset(state);
    if (!fromSlider && !Number.isNaN(yearNumber(state.year))) {
      years.recentre(yearBounds(state.year));
    }
    paintCalendarFields(el, state, MONTH_CHOICES);
    laterEl.value = String(state.later);
    overflowEl.value = state.overflow;
    const facts = yearsFacts(lib, state);
    const rows = facts && laterFacts(lib, state, facts);
    isoPlates.paint(el("plates"), platesOf(facts, true));
    paintLanesPager(chart, lanesContent(facts));
    isoPlates.paint(el("later-plates"), laterPlatesOf(rows, true));
    banglaPlates.paint(el("landing"), landingOf(rows, true));
    setHtml(el("sentence"), srOnly(summaryOf(state, facts, rows)));
    setHtml(el("links"), linksOf(state, facts));
    const calls = [
      ...(facts?.calls ?? []),
      ...(rows?.flatMap((row) => row.calls.slice(0, 1)) ?? []),
      ...(rows?.flatMap((row) => row.calls.slice(1)) ?? []),
    ];
    setHtml(el("calls-slot"), callsFrame(printCalls(calls), CALL_LINES));
  }

  function apply(next: AnniversaryState): void {
    state = next;
    years.set(state.year);
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      /* The year and its slider are the year control's, and the preset changes on "change". */
      if (e.target === presetEl || e.target === el("year")) return;
      if (e.target === el("year-slider").closest("gmt-range")) return;
      const { monthCode, day } = readCalendarFields(el);
      state = {
        ...state,
        monthCode,
        day,
        later: laterOf(laterEl.value, state.later),
        overflow: overflowOf(overflowEl.value, state.overflow),
      };
      draw();
    },
    { signal },
  );
  wirePresetChange(widgetEl, presetEl, presetState, apply, signal);
  apply(state);

  return { readState: () => state, apply };
}

export const mountBanglaAnniversaryDates: MountFn<BanglaAnniversaryDatesArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadBanglaLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
