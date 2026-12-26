/**
 * The Days Before New Year, mountable on its tool page and in the chat rail.
 *
 * The reader gives an ISO year and sees how each Zoroastrian calendar's year ends. Every date is a
 * library call (`days-before-new-year.ts` reads them, `-view.ts` and `-lanes.ts` write them).
 *
 * A drag of the year slider draws once a frame, the newest year only.
 */
import { findWidget, setHtml, srOnly } from "~/widgets/builders";
import { paintLanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import { isoPlates } from "~/widgets/families/zoroastrian/variant-plates";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  calendarToolMount,
  wirePresetChange,
  wireResults,
  type CalendarToolController,
} from "./calendar-tool-mount";
import {
  daysFacts,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  YEAR_BOUNDS,
  type DaysArgs,
  type DaysState,
} from "./days-before-new-year";
import { lanesContent } from "./days-before-new-year-lanes";
import {
  CALL_LINES,
  WIDGET_NAME,
  yearHeading,
} from "./days-before-new-year-template";
import {
  platesOf,
  projectionSlot,
  summaryOf,
} from "./days-before-new-year-view";
import { afterFrames } from "./slides/frames";
import type { MountFn } from "./widget-mount";
import { loadZoroastrianLib, type ZoroastrianLib } from "./zoroastrian-lib";

export type { DaysArgs } from "./days-before-new-year";
export { renderDaysBeforeNewYearTemplate } from "./days-before-new-year-template";

function setupWidget(
  root: HTMLElement,
  lib: ZoroastrianLib,
  signal: AbortSignal,
): CalendarToolController<DaysState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const yearEl = el<HTMLInputElement>("year");
  const chart = el("chart");
  const heading = el("reading-heading");

  let state = readArgs({});
  let pending = false;

  wireResults(widgetEl, chart, signal);
  const years = wireYearControl(
    widgetEl,
    el,
    signal,
    (year, fromSlider) => {
      state = { year };
      if (!fromSlider) {
        draw();
      } else if (!pending) {
        pending = true;
        afterFrames(
          window,
          1,
          () => {
            pending = false;
            draw();
          },
          signal,
        );
      }
    },
    { bounds: YEAR_BOUNDS },
  );

  function draw(): void {
    presetEl.value = matchPreset(state);
    if (yearEl.value !== state.year) years.set(state.year);
    const facts = daysFacts(lib, state);
    heading.textContent = yearHeading(state.year);
    isoPlates.paint(el("plates"), platesOf(facts));
    setHtml(el("sentence"), srOnly(summaryOf(facts)));
    setHtml(el("projection"), projectionSlot(facts.projection));
    paintLanesPager(chart, lanesContent(facts));
    setHtml(el("calls-slot"), callsFrame(facts.calls, CALL_LINES));
  }

  function apply(next: DaysState): void {
    state = next;
    draw();
  }

  wirePresetChange(widgetEl, presetEl, presetState, apply, signal);
  apply(state);

  return { readState: () => state, apply };
}

export const mountDaysBeforeNewYear: MountFn<DaysArgs> = calendarToolMount({
  widget: WIDGET_NAME,
  load: loadZoroastrianLib,
  isSeeded,
  readArgs,
  permalinkOf,
  setup: setupWidget,
});
