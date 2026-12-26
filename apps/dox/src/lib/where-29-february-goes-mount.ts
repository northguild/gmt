/**
 * Where 29 February Goes, mountable on its tool page and in the chat rail.
 *
 * The reader gives a year (typed, a preset or the slider) and sees where 29 February of it lands
 * in each calendar, over lanes of the days round it. Every date is a library call
 * (`where-29-february-goes.ts` reads them, `-view.ts` writes them).
 *
 * A leap year is read once and kept. A common year, and a year the library refuses, leave the
 * lanes of the last leap year read. A drag of the slider draws once a frame, the newest year only.
 */
import { findWidget, setHtml, srOnly } from "~/widgets/builders";
import {
  paintLanesPager,
  wireLanesPager,
} from "~/widgets/families/calendrical/lanes-pager";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  calendarToolMount,
  wireCalls,
  wirePresetChange,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { afterFrames } from "./slides/frames";
import {
  isSeeded,
  leapFacts,
  matchPreset,
  permalinkOf,
  presetYear,
  readArgs,
  type LeapFacts,
  type LeapState,
  type Where29FebruaryGoesArgs,
  type YearReading,
} from "./where-29-february-goes";
import { loadLeapLib, type LeapLib } from "./where-29-february-goes-lib";
import { WIDGET_NAME, YEAR_SPAN } from "./where-29-february-goes-template";
import {
  answerOf,
  captionOf,
  lanesContent,
  linksOf,
  summaryOf,
  type DayText,
} from "./where-29-february-goes-view";
import type { MountFn } from "./widget-mount";
import { leapYearAtOrBefore, readersYear } from "./year-input";

export type { Where29FebruaryGoesArgs } from "./where-29-february-goes";
export { renderWhere29FebruaryGoesTemplate } from "./where-29-february-goes-template";

function setupWidget(
  root: HTMLElement,
  lib: LeapLib,
  signal: AbortSignal,
  opening: string,
): CalendarToolController<LeapState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const yearEl = el<HTMLInputElement>("year");
  const chart = el("chart");

  let state: LeapState = { year: opening };
  let facts: LeapFacts | null = null;
  /** The last leap year read. */
  let reading: YearReading | null = null;
  /** The calendar whose page is open. */
  let open = lib.lanes[0]!.id;
  let pending = false;

  const dayText: DayText = (iso) =>
    lib.calendrical.plain.formatDate(iso, "en-GB", {
      day: "numeric",
      month: "long",
    });

  function drawCalls(): void {
    const calendar = facts?.calendars.find((c) => c.id === open);
    setHtml(el("calls-slot"), callsFrame(calendar?.calls ?? "", 3));
  }

  wireCalls(widgetEl, signal);
  wireLanesPager(chart, signal, {
    onRow: (row) => {
      open = row;
      drawCalls();
    },
  });
  const years = wireYearControl(
    widgetEl,
    el,
    signal,
    (year, fromSlider) => moveTo(year, fromSlider),
    { span: YEAR_SPAN },
  );

  /** The slider runs round the year shown, a step at a time from a leap year. */
  function recentre(year: number): void {
    const min = leapYearAtOrBefore(lib.isLeapYear, year - YEAR_SPAN);
    if (min === null) return;
    years.recentre({ min, max: min + 2 * YEAR_SPAN });
  }

  /** Draws the state. `fromSlider` keeps the slider's ends still while it is dragged. */
  function draw(fromSlider = false): void {
    const { year } = state;
    presetEl.value = matchPreset(year);
    if (yearEl.value !== year) years.set(year);
    facts = leapFacts(lib, state, reading);
    reading = facts.reading;
    if (!fromSlider && facts.asked !== null) recentre(facts.asked);
    setHtml(el("answer"), answerOf(facts));
    setHtml(el("caption"), captionOf(facts));
    chart.toggleAttribute("data-kept", reading !== null && !facts.leap);
    paintLanesPager(chart, lanesContent(lib.lanes, facts, dayText));
    setHtml(el("sentence"), srOnly(summaryOf(lib.lanes, facts)));
    setHtml(el("links"), linksOf(facts));
    drawCalls();
  }

  function apply(next: LeapState): void {
    state = next;
    draw();
  }

  function moveTo(year: string, fromSlider: boolean): void {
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
          draw(true);
        },
        signal,
      );
    }
  }

  wirePresetChange(
    widgetEl,
    presetEl,
    (value) => {
      const year = presetYear(value);
      return year === undefined ? undefined : { year };
    },
    apply,
    signal,
  );
  apply(state);

  return { readState: () => state, apply };
}

/** The mount, with the reader's year supplied: tests pass a fixed one so none reads the clock. */
export function createWhere29FebruaryGoesMount(
  thisYear: () => number,
): MountFn<Where29FebruaryGoesArgs> {
  return (root, args, signal) => {
    /* The last leap year up to the reader's; the library is asked once it has loaded. */
    let opening = "";
    return calendarToolMount({
      widget: WIDGET_NAME,
      load: loadLeapLib,
      isSeeded,
      readArgs: (seed: Where29FebruaryGoesArgs) => readArgs(seed, opening),
      permalinkOf,
      setup: (node: HTMLElement, lib: LeapLib, stop: AbortSignal) => {
        const year = thisYear();
        opening = String(leapYearAtOrBefore(lib.isLeapYear, year) ?? year);
        return setupWidget(node, lib, stop, opening);
      },
    })(root, args, signal);
  };
}

export const mountWhere29FebruaryGoes =
  createWhere29FebruaryGoesMount(readersYear);
