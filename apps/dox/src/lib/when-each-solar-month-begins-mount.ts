/**
 * When Each Solar Month Begins, mountable on its tool page and in the chat rail.
 *
 * The reader gives an ISO day (typed, a month arrow, a preset or the day slider) and reads it in
 * five solar calendars, over lanes of its ISO month and a strip of its ISO year. Every date is a
 * library call (`when-each-solar-month-begins.ts` reads them, `-view.ts` writes them).
 *
 * A day is read once and kept, so a slide inside the month reads nothing twice and the lanes stay
 * still. A refused date is NO SIGNAL in the plates, and the last month stays with no day marked.
 */
import { setHtml, srOnly } from "~/widgets/builders";
import {
  laneChart,
  paintLanesPager,
  wireLaneLabels,
} from "~/widgets/families/calendrical/lanes-pager";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import {
  calendarToolMount,
  nextController,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { loadSolarStartsLib, type SolarStartsLib } from "./solar-starts-lib";
import { datedDayParts } from "./dated-day-mount";
import type { MountFn } from "./widget-mount";
import {
  isSeeded,
  matchPreset,
  permalinkOf,
  presetDate,
  readArgs,
  startsOf,
  type DayReadings,
  type SolarStartsArgs,
  type SolarStartsState,
  type SolarMonths,
} from "./when-each-solar-month-begins";
import {
  CALL_LINES,
  WIDGET_NAME,
} from "./when-each-solar-month-begins-template";
import { yearContent } from "./when-each-solar-month-begins-lanes";
import {
  monthContent,
  platesOf,
  solarPlates,
  summaryOf,
} from "./when-each-solar-month-begins-view";
import { readersDate } from "./year-input";

export type { SolarStartsArgs } from "./when-each-solar-month-begins";
export { renderWhenEachSolarMonthBeginsTemplate } from "./when-each-solar-month-begins-template";

function setupWidget(
  root: HTMLElement,
  lib: SolarStartsLib,
  signal: AbortSignal,
  today: string,
): CalendarToolController<SolarStartsState> {
  const { widgetEl, el, daySlider, chart, wire } = datedDayParts(
    root,
    WIDGET_NAME,
    signal,
    today,
  );
  const strip = el("strip");
  const stripId = el("year").id;
  const known = new Map<string, DayReadings>();

  let state: SolarStartsState = { date: today };
  /** The month and year of the last date the library took. */
  let shown: SolarMonths | null = null;
  let labels: AbortController | null = null;
  let stripDrawn = "";

  const write = {
    dayOf: (iso: string): string => lib.parseDayFromDate(iso),
    dateOf: (iso: string): string =>
      lib.calendar.formatDate(iso, "en", { month: "short", day: "numeric" }),
  };
  const monthLabel = (iso: string): string =>
    lib.calendar.formatDate(iso, "en", { month: "short" });

  const paintControls = wire({
    step: (date, months) => lib.calendar.addDate(date, { months }),
    matchPreset,
    presetDate,
    apply,
  });

  function draw(): void {
    const { date } = state;
    paintControls(date);
    const facts = startsOf(lib, date, known);
    const marked = facts.kind === "ok";
    if (facts.kind === "ok") shown = facts;
    paintSlider(marked);
    solarPlates.paint(el("plates"), platesOf(facts));
    paintLanesPager(chart, monthContent(shown, marked, write));
    paintStrip();
    setHtml(el("sentence"), srOnly(summaryOf(facts)));
    setHtml(el("calls-slot"), callsFrame(facts.calls, CALL_LINES));
  }

  /** The strip is written again only when it changed, and its labels kept apart. */
  function paintStrip(): void {
    const next = laneChart({ id: stripId, ...yearContent(shown, monthLabel) });
    if (next.value === stripDrawn) return;
    stripDrawn = next.value;
    setHtml(strip, next);
    labels = nextController(signal, labels);
    wireLaneLabels(strip, labels.signal);
  }

  function paintSlider(marked: boolean): void {
    if (shown === null) return;
    const dates = shown.month;
    daySlider.formatValue = (n) => dates[n] ?? "";
    daySlider.max = dates.length - 1;
    daySlider.ends = [dates[0]!, dates.at(-1)!];
    if (marked) daySlider.value = dates.indexOf(shown.date);
  }

  function apply(next: SolarStartsState): void {
    state = next;
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target !== daySlider) return;
      const date = shown?.month[daySlider.value];
      if (date !== undefined) apply({ date });
    },
    { signal },
  );
  apply(state);

  return { readState: () => state, apply };
}

/** The mount, with the reader's day supplied: tests pass a fixed one so none reads the clock. */
function createWhenEachSolarMonthBeginsMount(
  today: () => string,
): MountFn<SolarStartsArgs> {
  return calendarToolMount({
    widget: WIDGET_NAME,
    load: loadSolarStartsLib,
    isSeeded,
    readArgs: (args: SolarStartsArgs) => readArgs(args, today()),
    permalinkOf,
    setup: (root: HTMLElement, lib: SolarStartsLib, signal: AbortSignal) =>
      setupWidget(root, lib, signal, today()),
  });
}

export const mountWhenEachSolarMonthBegins =
  createWhenEachSolarMonthBeginsMount(readersDate);
