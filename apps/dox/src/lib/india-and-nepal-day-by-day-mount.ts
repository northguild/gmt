/**
 * India and Nepal, Day by Day, mountable on its tool page and in the chat rail.
 *
 * The reader gives an ISO day (typed, an arrow that moves a Nepal Sambat month, a preset, the day
 * slider or a row of the overview) and reads it in the Hindu lunisolar calendar and in Nepal Sambat, over
 * the whole Nepal Sambat month. Every date is a library call (`india-and-nepal-day-by-day.ts`
 * reads them, `-view.ts` and `-overview.ts` write them).
 *
 * A day is read once and kept. The month is drawn again only when it changes; inside a month the
 * chosen mark alone moves. Every day of the range is then read in slices, which `signal` stops. A
 * refused date is NO SIGNAL in the plates, and the last month stays with no day marked.
 */
import { setHtml, srOnly } from "~/widgets/builders";
import { paintDayThreads } from "~/widgets/families/calendrical/day-threads";
import {
  centerCurrentRows,
  paintLanesPager,
  wireStepsPages,
} from "~/widgets/families/calendrical/lanes-pager";
import { showPagerRow } from "~/widgets/builders/pager";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { datedDayParts } from "./dated-day-mount";
import {
  dayOf,
  isSeeded,
  matchPreset,
  monthOf,
  monthStepOf,
  overviewOf,
  permalinkOf,
  presetDate,
  readArgs,
  type DayPair,
  type IndiaNepalArgs,
  type IndiaNepalState,
  type MonthFacts,
  type Overview,
} from "./india-and-nepal-day-by-day";
import {
  loadIndiaNepalLib,
  type IndiaNepalLib,
} from "./india-and-nepal-day-by-day-lib";
import { overviewContent } from "./india-and-nepal-day-by-day-overview";
import {
  CALL_LINES,
  heldLine,
  WIDGET_NAME,
} from "./india-and-nepal-day-by-day-template";
import {
  drawingOf,
  indiaNepalPlates,
  MONTH_SAMPLES,
  monthLine,
  platesOf,
  summaryOf,
  scannedLine,
  yearLine,
  YEAR_SAMPLES,
} from "./india-and-nepal-day-by-day-view";
import type { MountFn } from "./widget-mount";
import { createSlicer } from "./yield-to-main";
import { readersDate } from "./year-input";

export type { IndiaNepalArgs } from "./india-and-nepal-day-by-day";
export { renderIndiaAndNepalDayByDayTemplate } from "./india-and-nepal-day-by-day-template";

function setupWidget(
  root: HTMLElement,
  lib: IndiaNepalLib,
  signal: AbortSignal,
  today: string,
): CalendarToolController<IndiaNepalState> {
  const { widgetEl, el, daySlider, chart, wire } = datedDayParts(
    root,
    WIDGET_NAME,
    signal,
    today,
  );
  const known = new Map<string, DayPair>();
  const idOf = (name: string): string => el("chart").id.replace(/chart$/, name);

  let state: IndiaNepalState = readArgs({});
  /** The month of the last date Nepal Sambat read. */
  let shown: MonthFacts | null = null;
  let drawn: MonthFacts | null = null;
  let overview: Overview | null = null;
  let yearShown = "";
  /** The shown day, where both calendars read it. */
  let chosen: string | null = null;

  const monthLabel = (iso: string): string =>
    lib.calendar.formatDate(iso, "en", { month: "short" });

  const paintControls = wire({
    step: (date, months) => monthStepOf(lib, date, months),
    matchPreset,
    presetDate,
    apply,
  });
  wireStepsPages(chart, signal);
  chart.addEventListener(
    "click",
    (e) => {
      if (!(e.target instanceof Element)) return;
      const row = e.target.closest("[data-steps] button");
      if (row !== null) apply({ date: row.textContent!.trim() });
    },
    { signal },
  );

  function draw(): void {
    const { date } = state;
    paintControls(date);
    const facts = dayOf(lib, date, known);
    chosen = facts.kind === "ok" ? facts.iso : null;
    if (chosen !== null && !shown?.days.some((day) => day.iso === chosen)) {
      shown = monthOf(lib, chosen, known);
    }
    paintSlider();
    indiaNepalPlates.paint(el("plates"), platesOf(facts));
    setHtml(el("year-line"), heldLine(yearLine(facts), YEAR_SAMPLES));
    setHtml(el("month-line"), heldLine(monthLine(shown), MONTH_SAMPLES));
    paintDrawing();
    paintOverview();
    setHtml(el("sentence"), srOnly(summaryOf(facts)));
    setHtml(el("calls-slot"), callsFrame(facts.calls, CALL_LINES));
  }

  function paintDrawing(): void {
    if (shown !== drawn) {
      drawn = shown;
      setHtml(el("drawing"), drawingOf(shown, chosen));
    } else paintDayThreads(el("drawing"), chosen);
  }

  function paintOverview(): void {
    paintLanesPager(chart, overviewContent(overview, chosen, idOf, monthLabel));
    if (overview === null || chosen === null) return;
    // The page moves to the chosen day's year only when the year changes, so a reader can look on.
    const year = lib.calendar.parseYearFromCalendarDate(chosen);
    if (year !== yearShown) {
      yearShown = year;
      showPagerRow(chart, year);
    }
    for (const row of chart.querySelectorAll("tbody tr")) {
      const on = row.querySelector("button")?.textContent?.trim() === chosen;
      if (on) row.setAttribute("aria-current", "true");
      else row.removeAttribute("aria-current");
    }
    centerCurrentRows(chart);
  }

  function paintSlider(): void {
    if (shown === null) return;
    const dates = shown.days.map((day) => day.iso);
    daySlider.formatValue = (n) => dates[n] ?? "";
    daySlider.max = dates.length - 1;
    daySlider.ends = [dates[0]!, dates.at(-1)!];
    if (chosen !== null) daySlider.value = dates.indexOf(chosen);
  }

  function apply(next: IndiaNepalState): void {
    state = next;
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target !== daySlider) return;
      const day = shown?.days[daySlider.value];
      if (day !== undefined) apply({ date: day.iso });
    },
    { signal },
  );

  /** Reads every day of the range once, in slices, then fills the overview. */
  async function scanAll(): Promise<void> {
    const read = await overviewOf(lib, createSlicer(), signal, known);
    if (read === null || signal.aborted) return;
    overview = read;
    paintOverview();
    el("scan").textContent = scannedLine(read);
    widgetEl.dataset["state"] = "ready";
  }

  widgetEl.dataset["state"] = "scanning";
  apply(state);
  void scanAll();

  return { readState: () => state, apply };
}

/** The mount, with the reader's day supplied: tests pass a fixed one so none reads the clock. */
function createIndiaAndNepalDayByDayMount(
  today: () => string,
): MountFn<IndiaNepalArgs> {
  return calendarToolMount({
    widget: WIDGET_NAME,
    load: loadIndiaNepalLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: (root: HTMLElement, lib: IndiaNepalLib, signal: AbortSignal) =>
      setupWidget(root, lib, signal, today()),
  });
}

export const mountIndiaAndNepalDayByDay =
  createIndiaAndNepalDayByDayMount(readersDate);
