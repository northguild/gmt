/**
 * The Bangla Rule Split, mountable on its tool page and in the chat rail.
 *
 * The reader gives an ISO day (typed, a preset, the day or the year slider) and reads it under
 * all three rules, over lanes of the ISO year it falls in. Every date is a library call
 * (`bangla-rule-split.ts` reads them, `-view.ts` writes them).
 *
 * A year is read once and kept: a move of the day slider reads one day and repaints the marks. A
 * drag of the year slider draws once a frame, the newest year only. A refused date is NO SIGNAL
 * in the plates, and the year stays as last drawn with no day marked.
 */
import { findWidget, setHtml, srOnly } from "~/widgets/builders";
import { banglaPlates } from "~/widgets/families/bangla/rule-plates";
import { paintLanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import type { GmtRange } from "~/widgets/primitives/range/range";
import { loadBanglaLib, type BanglaLib } from "./bangla-lib";
import {
  isSeeded,
  matchPreset,
  permalinkOf,
  presetDate,
  readArgs,
  splitFacts,
  yearStanding,
  type BanglaRuleSplitArgs,
  type SplitState,
  type YearStanding,
} from "./bangla-rule-split";
import { WIDGET_NAME, YEAR_SPAN } from "./bangla-rule-split-template";
import {
  lanesContent,
  linksOf,
  platesOf,
  summaryOf,
} from "./bangla-rule-split-view";
import {
  calendarToolMount,
  wirePresetChange,
  wireResults,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { afterFrames } from "./slides/frames";
import type { MountFn } from "./widget-mount";
import {
  isoDateOfYear,
  readersDate,
  sliderRange,
  yearNumber,
} from "./year-input";

export type { BanglaRuleSplitArgs } from "./bangla-rule-split";
export { renderBanglaRuleSplitTemplate } from "./bangla-rule-split-template";

function setupWidget(
  root: HTMLElement,
  lib: BanglaLib,
  signal: AbortSignal,
  today: string,
): CalendarToolController<SplitState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const dateEl = el<HTMLInputElement>("date");
  const yearEl = el<HTMLInputElement>("year");
  const daySlider = el("day").closest<GmtRange>("gmt-range")!;
  const chart = el("chart");

  let state: SplitState = { date: today };
  /** The day a year change counts from: the last one set by anything but the year controls. */
  let anchor = today;
  /** The last ISO year read. */
  let standing: YearStanding | null = null;
  let pending = false;

  const yearOf = (date: string): number =>
    yearNumber(lib.calendar.parseYearFromCalendarDate(date));
  const monthLabel = (iso: string): string =>
    lib.calendar.formatDate(iso, "en", { month: "short" });

  wireResults(widgetEl, chart, signal);
  const years = wireYearControl(
    widgetEl,
    el,
    signal,
    (text, fromSlider) => moveToYear(yearNumber(text), fromSlider),
    { span: YEAR_SPAN },
  );

  /** Draws the state. `fromSlider` keeps the year slider's ends still while it is dragged. */
  function draw(fromSlider = false): void {
    const { date } = state;
    presetEl.value = matchPreset(date);
    if (dateEl.value !== date) dateEl.value = date;
    const facts = splitFacts(lib, date);
    const read = facts.reading !== null;
    if (read) {
      const year = yearOf(date);
      if (standing?.year !== year) standing = yearStanding(lib, year);
      if (yearNumber(yearEl.value) !== year) years.set(String(year));
      if (!fromSlider) years.recentre(sliderRange(year, YEAR_SPAN));
      paintDay(standing, date);
    }
    banglaPlates.paint(el("plates"), platesOf(facts));
    paintLanesPager(
      chart,
      lanesContent(standing, read ? date : null, monthLabel),
    );
    setHtml(el("sentence"), srOnly(summaryOf(facts)));
    setHtml(el("links"), linksOf(facts));
    setHtml(el("calls-slot"), callsFrame(facts.calls, 3));
  }

  function paintDay({ window }: YearStanding, date: string): void {
    const { dates } = window;
    if (dates.length === 0) return;
    daySlider.formatValue = (n) => dates[n] ?? "";
    daySlider.max = dates.length - 1;
    daySlider.ends = [dates[0]!, dates.at(-1)!];
    daySlider.value = dates.indexOf(date);
  }

  function apply(next: SplitState): void {
    state = next;
    anchor = next.date;
    draw();
  }

  /**
   * The same day in another year, as the library adds years; from a refused date, 1 January. Text
   * that is no year, and a year the library has no date in, leave no date to read.
   */
  function moveToYear(year: number, fromSlider: boolean): void {
    const isYear = Number.isInteger(year);
    if (isYear && splitFacts(lib, anchor).reading === null) {
      anchor = isoDateOfYear(year, "01-01");
    }
    state = {
      date: isYear
        ? lib.calendar.addDate(anchor, { years: year - yearOf(anchor) })
        : "",
    };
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

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === daySlider) {
        const date = standing?.window.dates[daySlider.value];
        if (date !== undefined) apply({ date });
      } else if (e.target === dateEl) {
        apply({ date: dateEl.value });
      }
    },
    { signal },
  );
  wirePresetChange(
    widgetEl,
    presetEl,
    (value) => {
      const date = presetDate(value);
      return date === undefined ? undefined : { date };
    },
    apply,
    signal,
  );
  apply(state);

  return { readState: () => state, apply };
}

/** The mount, with the reader's day supplied: tests pass a fixed one so none reads the clock. */
export function createBanglaRuleSplitMount(
  today: () => string,
): MountFn<BanglaRuleSplitArgs> {
  return calendarToolMount({
    widget: WIDGET_NAME,
    load: loadBanglaLib,
    isSeeded,
    readArgs: (args: BanglaRuleSplitArgs) => readArgs(args, today()),
    permalinkOf,
    setup: (root: HTMLElement, lib: BanglaLib, signal: AbortSignal) =>
      setupWidget(root, lib, signal, today()),
  });
}

export const mountBanglaRuleSplit = createBanglaRuleSplitMount(readersDate);
