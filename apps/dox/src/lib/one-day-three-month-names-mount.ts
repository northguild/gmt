/**
 * One Day, Three Readings, mountable on its tool page and in the chat rail.
 *
 * The reader gives an ISO day (typed, a month arrow, a preset or the day slider) and reads it in
 * three reckonings, over a ribbon of the Moon's halves and a lane of months for each. Every date is
 * a library call (`one-day-three-month-names.ts` reads them, `-view.ts` writes them).
 *
 * The window is the days either side of the date last set by anything but the slider, so a drag
 * moves the marks and never the lanes. A day is read once and kept. A refused date is NO SIGNAL in
 * the plates, and the window stays as last drawn with no day marked.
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
import {
  loadHinduLunisolarLib,
  type HinduLunisolarLib,
} from "./hindu-lunisolar-lib";
import {
  isSeeded,
  matchPreset,
  namesOf,
  permalinkOf,
  presetDate,
  readArgs,
  windowOf,
  type NamesWindow,
  type OneDayArgs,
  type OneDayState,
} from "./one-day-three-month-names";
import { CALL_LINES, WIDGET_NAME } from "./one-day-three-month-names-template";
import {
  lanesContent,
  namesPlates,
  platesOf,
  ribbonContent,
  summaryOf,
} from "./one-day-three-month-names-view";
import { datedDayParts } from "./dated-day-mount";
import type { MountFn } from "./widget-mount";
import { readersDate } from "./year-input";

export type { OneDayArgs } from "./one-day-three-month-names";
export { renderOneDayThreeMonthNamesTemplate } from "./one-day-three-month-names-template";

function setupWidget(
  root: HTMLElement,
  lib: HinduLunisolarLib,
  signal: AbortSignal,
  today: string,
): CalendarToolController<OneDayState> {
  const { widgetEl, el, daySlider, chart, wire } = datedDayParts(
    root,
    WIDGET_NAME,
    signal,
    today,
  );
  const ribbon = el("ribbon");
  const ribbonId = el("half").id;

  let state: OneDayState = { date: today };
  /** The days either side of the last date set by anything but the slider. */
  let window: NamesWindow | null = null;
  let labels: AbortController | null = null;
  let ribbonDrawn = "";

  const monthLabel = (iso: string): string =>
    lib.calendar.formatDate(iso, "en", { month: "short" });

  const paintControls = wire({
    // One step for the page's three readings: a month counted from new moon to new moon.
    step: (date, months) =>
      lib.hindu.addDateInHinduLunisolarCalendar(
        date,
        { months },
        "shaka-amanta",
      ),
    matchPreset,
    presetDate,
    apply,
  });

  /** Draws the state. `keep` holds the window still while the slider is dragged. */
  function draw(keep = false): void {
    const { date } = state;
    paintControls(date);
    const names = namesOf(lib, date);
    if (names.kind !== "refused" && !keep) {
      window = windowOf(lib, date, window?.readings);
    }
    const shown = names.kind === "refused" ? null : date;
    paintSlider(shown);
    namesPlates.paint(el("plates"), platesOf(names));
    paintRibbon(shown);
    paintLanesPager(chart, lanesContent(window, shown, names, monthLabel));
    setHtml(el("sentence"), srOnly(summaryOf(date, names)));
    setHtml(el("calls-slot"), callsFrame(names.calls, CALL_LINES));
  }

  /** The ribbon is written again only when it changed, and its labels kept apart. */
  function paintRibbon(shown: string | null): void {
    const next = laneChart({ id: ribbonId, ...ribbonContent(window, shown) });
    if (next.value === ribbonDrawn) return;
    ribbonDrawn = next.value;
    setHtml(ribbon, next);
    labels = nextController(signal, labels);
    wireLaneLabels(ribbon, labels.signal);
  }

  function paintSlider(shown: string | null): void {
    const dates = window?.dates ?? [];
    if (dates.length === 0) return;
    daySlider.formatValue = (n) => dates[n] ?? "";
    daySlider.max = dates.length - 1;
    daySlider.ends = [dates[0]!, dates.at(-1)!];
    if (shown !== null) daySlider.value = dates.indexOf(shown);
  }

  function apply(next: OneDayState): void {
    state = next;
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target !== daySlider) return;
      const date = window?.dates[daySlider.value];
      if (date === undefined) return;
      state = { date };
      draw(true);
    },
    { signal },
  );
  apply(state);

  return { readState: () => state, apply };
}

/** The mount, with the reader's day supplied: tests pass a fixed one so none reads the clock. */
export function createOneDayThreeMonthNamesMount(
  today: () => string,
): MountFn<OneDayArgs> {
  return calendarToolMount({
    widget: WIDGET_NAME,
    load: loadHinduLunisolarLib,
    isSeeded,
    readArgs: (args: OneDayArgs) => readArgs(args, today()),
    permalinkOf,
    setup: (root: HTMLElement, lib: HinduLunisolarLib, signal: AbortSignal) =>
      setupWidget(root, lib, signal, today()),
  });
}

export const mountOneDayThreeMonthNames =
  createOneDayThreeMonthNamesMount(readersDate);
