/**
 * Birthday by Sunrise, mountable on its tool page and in the chat rail.
 *
 * The reader gives a birth date and says whether it was before or after sunrise, then reads the
 * day under three Zoroastrian calendars and eight birthdays of it. Every date is a library call
 * (`birthday-by-sunrise.ts` reads them, `-view.ts` and `-figure.ts` write them).
 *
 * A drag of the birthday slider draws once a frame, the newest number only.
 */
import { findWidget, setHtml, srOnly } from "~/widgets/builders";
import {
  laneChart,
  paintLanesPager,
  wireLaneLabels,
} from "~/widgets/families/calendrical/lanes-pager";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import { zoroastrianPlates } from "~/widgets/families/zoroastrian/variant-plates";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  birthdayFacts,
  FIRST_BOUNDS,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  sunriseOf,
  type BirthdayArgs,
  type BirthdayFacts,
  type BirthdayState,
} from "./birthday-by-sunrise";
import { FIGURE_AXIS, figureLanes } from "./birthday-by-sunrise-figure";
import { CALL_LINES, WIDGET_NAME } from "./birthday-by-sunrise-template";
import {
  birthdayPlates,
  birthdayPlatesOf,
  birthPlatesOf,
  lanesContent,
  projectionSlot,
  summaryOf,
} from "./birthday-by-sunrise-view";
import {
  calendarToolMount,
  nextController,
  wirePresetChange,
  wireResults,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { overflowOf } from "./overflow-choices";
import { afterFrames } from "./slides/frames";
import type { MountFn } from "./widget-mount";
import { loadZoroastrianLib, type ZoroastrianLib } from "./zoroastrian-lib";

export type { BirthdayArgs } from "./birthday-by-sunrise";
export { renderBirthdayBySunriseTemplate } from "./birthday-by-sunrise-template";

function setupWidget(
  root: HTMLElement,
  lib: ZoroastrianLib,
  signal: AbortSignal,
): CalendarToolController<BirthdayState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const dateEl = el<HTMLInputElement>("date");
  const sunriseEl = el<HTMLSelectElement>("sunrise");
  const overflowEl = el<HTMLSelectElement>("overflow");
  const firstEl = el<HTMLInputElement>("year");
  const figure = el("figure");
  const chart = el("chart");

  let state = readArgs({});
  let pending = false;
  let drawn = "";
  let labels = new AbortController();

  wireResults(widgetEl, chart, signal);
  const first = wireYearControl(
    widgetEl,
    el,
    signal,
    (value, fromSlider) => {
      state = { ...state, first: value };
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
    { bounds: FIRST_BOUNDS },
  );

  /** The figure is written again only when it changed, and its labels kept apart. */
  function paintFigure(facts: BirthdayFacts): void {
    const next = laneChart({
      id: `${figure.id}-lanes`,
      lanes: figureLanes(facts),
      axis: FIGURE_AXIS,
    });
    if (next.value === drawn) return;
    drawn = next.value;
    setHtml(figure, next);
    labels = nextController(signal, labels);
    wireLaneLabels(figure, labels.signal);
  }

  function draw(): void {
    presetEl.value = matchPreset(state);
    if (dateEl.value !== state.date) dateEl.value = state.date;
    sunriseEl.value = state.sunrise;
    overflowEl.value = state.overflow;
    if (firstEl.value !== state.first) first.set(state.first);
    const facts = birthdayFacts(lib, state);
    paintFigure(facts);
    zoroastrianPlates.paint(el("plates"), birthPlatesOf(facts));
    birthdayPlates.paint(el("later-plates"), birthdayPlatesOf(facts));
    setHtml(el("sentence"), srOnly(summaryOf(facts)));
    setHtml(el("projection"), projectionSlot(facts.projection));
    paintLanesPager(chart, lanesContent(facts));
    setHtml(el("calls-slot"), callsFrame(facts.calls, CALL_LINES));
  }

  function apply(next: BirthdayState): void {
    state = next;
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === dateEl) {
        state = { ...state, date: dateEl.value };
      } else if (e.target === sunriseEl) {
        state = {
          ...state,
          sunrise: sunriseOf(sunriseEl.value, state.sunrise),
        };
      } else if (e.target === overflowEl) {
        state = {
          ...state,
          overflow: overflowOf(overflowEl.value, state.overflow),
        };
      } else {
        // The number, its slider and the preset are wired on their own.
        return;
      }
      draw();
    },
    { signal },
  );
  wirePresetChange(widgetEl, presetEl, presetState, apply, signal);
  apply(state);

  return { readState: () => state, apply };
}

export const mountBirthdayBySunrise: MountFn<BirthdayArgs> = calendarToolMount({
  widget: WIDGET_NAME,
  load: loadZoroastrianLib,
  isSeeded,
  readArgs,
  permalinkOf,
  setup: setupWidget,
});
