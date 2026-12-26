/**
 * One Festival, Three Dates, mountable on its tool page and in the chat rail.
 *
 * The reader picks a festival, or gives a month and a day, and an ISO year. Every date is a
 * library call (`one-festival-three-dates.ts` reads them, `-chart.ts` the lines and `-view.ts`
 * writes them).
 *
 * The plates and the table are read at once. The chart's lines are built in slices, once per month
 * and day, and a change of year only moves the cursor. A drag of the year slider draws once a
 * frame, the newest year only.
 */
import { FESTIVALS, MONTH_CHOICES } from "~/data/zoroastrian-calendar";
import {
  findWidget,
  setHtml,
  srOnly,
  wireDisclosure,
} from "~/widgets/builders";
import { wirePagers } from "~/widgets/builders/pager";
import {
  paintCalendarFields,
  readCalendarFields,
} from "~/widgets/families/calendrical/calendar-date-fields";
import {
  paintDateCursor,
  paintDateLines,
} from "~/widgets/families/calendrical/date-lines";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import { isoPlates } from "~/widgets/families/zoroastrian/variant-plates";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  calendarToolMount,
  latestScan,
  wirePresetChange,
  type CalendarToolController,
} from "./calendar-tool-mount";
import {
  dayName,
  festivalFacts,
  isSeeded,
  matchPreset,
  OTHER_DAY,
  permalinkOf,
  presetState,
  readArgs,
  tableRows,
  type FestivalArgs,
  type FestivalState,
} from "./one-festival-three-dates";
import {
  chartView,
  festivalSeries,
  type FestivalSeries,
} from "./one-festival-three-dates-chart";
import {
  CALL_LINES,
  datesHeading,
  WIDGET_NAME,
  YEAR_BOUNDS,
} from "./one-festival-three-dates-template";
import {
  captionOf,
  platesOf,
  projectionSlot,
  summaryOf,
  tableOf,
} from "./one-festival-three-dates-view";
import { afterFrames } from "./slides/frames";
import type { MountFn } from "./widget-mount";
import { INTEGER, yearNumber } from "./year-input";
import { loadZoroastrianLib, type ZoroastrianLib } from "./zoroastrian-lib";
import { VARIANTS } from "./zoroastrian-reader";

export type { FestivalArgs } from "./one-festival-three-dates";
export { renderOneFestivalThreeDatesTemplate } from "./one-festival-three-dates-template";

function setupWidget(
  root: HTMLElement,
  lib: ZoroastrianLib,
  signal: AbortSignal,
): CalendarToolController<FestivalState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const festivalEl = el<HTMLSelectElement>("festival");
  const yearEl = el<HTMLInputElement>("year");
  const chart = el("chart");
  const heading = el("reading-heading");

  let state = readArgs({});
  let pending = false;
  /** What the chart shows or is being built for: the day's name, month code and number. */
  let shown: string | null = null;
  /** The lines of each month and day already built. */
  const built = new Map<string, FestivalSeries>();
  let series: FestivalSeries | null = null;

  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });
  wirePagers(widgetEl, signal);
  const years = wireYearControl(
    widgetEl,
    el,
    signal,
    (year, fromSlider) => moveToYear(year, fromSlider),
    { bounds: YEAR_BOUNDS },
  );

  const view = () => {
    const year = yearNumber(state.year);
    return chartView(
      lib,
      series,
      dayName(state),
      Number.isInteger(year) ? year : null,
    );
  };

  /** The month and day whose lines are wanted, or `null` where the day is no number. */
  const wanted = (): string | null =>
    INTEGER.test(state.day.trim())
      ? `${state.monthCode} ${Number(state.day)}`
      : null;

  const scan = latestScan<{ series: FestivalSeries | null }>(widgetEl, signal, {
    start() {
      series = null;
      paintDateLines(chart, view());
    },
    async read(stop, slicer) {
      const key = wanted();
      if (key === null) return { series: null };
      const kept = built.get(key);
      if (kept !== undefined) return { series: kept };
      const read = await festivalSeries(
        lib,
        { monthCode: state.monthCode, day: Number(state.day) },
        slicer,
        stop,
      );
      if (read === null) return null;
      built.set(key, read);
      return { series: read };
    },
    draw(reading) {
      series = reading.series;
      paintDateLines(chart, view());
    },
  });

  function draw(): void {
    presetEl.value = matchPreset(state);
    if (festivalEl.value !== state.festival) festivalEl.value = state.festival;
    if (yearEl.value !== state.year) years.set(state.year);
    paintCalendarFields(el, state, MONTH_CHOICES);

    const facts = festivalFacts(lib, state);
    heading.textContent = datesHeading(state.year);
    isoPlates.paint(el("plates"), platesOf(facts));
    setHtml(el("sentence"), srOnly(summaryOf(facts)));
    setHtml(el("projection"), projectionSlot(facts.projection));
    setHtml(el("caption"), captionOf(facts.year));
    const rows = tableRows(lib, facts);
    VARIANTS.forEach((variant, i) => {
      const slot = widgetEl.querySelector<HTMLElement>(
        `[data-table="${variant}"]`,
      )!;
      setHtml(slot, tableOf(variant, facts, rows[i] ?? []));
    });
    setHtml(el("calls-slot"), callsFrame(facts.calls, CALL_LINES));

    const next = wanted() === null ? "" : `${dayName(state)}|${wanted()}`;
    if (next !== shown) {
      shown = next;
      void scan();
    } else {
      paintDateCursor(chart, view());
    }
  }

  function apply(next: FestivalState): void {
    state = next;
    draw();
  }

  function moveToYear(year: string, fromSlider: boolean): void {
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
          draw();
        },
        signal,
      );
    }
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === festivalEl) {
        const festival = FESTIVALS.find((f) => f.id === festivalEl.value);
        apply(
          festival === undefined
            ? { ...state, festival: OTHER_DAY }
            : {
                ...state,
                festival: festival.id,
                monthCode: festival.monthCode,
                day: String(festival.day),
              },
        );
      } else if (e.target === el("month") || e.target === el("day")) {
        const { monthCode, day } = readCalendarFields(el);
        apply({ ...state, festival: OTHER_DAY, monthCode, day });
      }
    },
    { signal },
  );
  wirePresetChange(widgetEl, presetEl, presetState, apply, signal);
  apply(state);

  return { readState: () => state, apply };
}

export const mountOneFestivalThreeDates: MountFn<FestivalArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadZoroastrianLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
