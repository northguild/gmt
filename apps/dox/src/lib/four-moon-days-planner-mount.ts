/**
 * Four Moon Days Planner, mountable on its tool page and in the chat rail.
 *
 * The reader picks a calendar and a lunar year and reads the four moon days of each month: a year
 * grid, one page a month, the year's counts and a list to copy. Every date, weekday, month code
 * and count is a library call (`four-moon-days-planner.ts` reads them, `-view.ts` writes them).
 *
 * `renderMoonDaysTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`. Each draw reads one month a turn under its own controller,
 * chained to the mount's signal; the widget says `scanning` until the last month is read.
 */
import {
  MOON_DAY_PRESETS,
  type MoonDayCalendar,
} from "~/data/four-moon-days-planner-presets";
import {
  findWidget,
  setHtml,
  srOnly,
  wireDisclosure,
} from "~/widgets/builders";
import { unbrokenDates } from "~/widgets/builders/nobreak";
import { wirePagers } from "~/widgets/builders/pager";
import {
  paintDayGrid,
  wireDayGrid,
} from "~/widgets/families/calendrical/day-grid";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { paintSignalPlates } from "~/widgets/families/holiday/signal-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import { fieldOf, WIDEST_LUNAR_READ } from "./calendrical-calls";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { printCalls } from "./calendrical-text";
import { MOON_DAY_RANGES, moonDayFacts } from "./four-moon-days-planner";
import {
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  withYear,
  type MoonDayArgs,
  type MoonDayInput,
} from "./four-moon-days-planner-state";
import { CALL_LINES, WIDGET_NAME } from "./four-moon-days-planner-template";
import {
  GRID_UNIT,
  NEXT_SAMPLES,
  WHY_SAMPLES,
  gridLabel,
  gridRows,
  listText,
  moonPager,
  moonPlates,
  nextText,
  summaryOf,
  whyText,
  type MoonReading,
} from "./four-moon-days-planner-view";
import { lunarYearBoundsAround } from "./lunar-year-bounds";
import type { MountFn } from "./widget-mount";
import { createSlicer } from "./yield-to-main";
import { INTEGER, readersDate, yearNumber } from "./year-input";

export type { MoonDayArgs } from "./four-moon-days-planner-state";

export { renderMoonDaysTemplate } from "./four-moon-days-planner-template";

function setupWidget(
  root: HTMLElement,
  lib: CalendricalLib,
  signal: AbortSignal,
): CalendarToolController<MoonDayInput> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const calendarEl = el<HTMLSelectElement>("calendar");
  const gridEl = el("grid");
  const frameEl = el("year-frame");
  const copyEl = widgetEl.querySelector("gmt-copy")!;

  let state = withYear(lib, readArgs({}));
  /** The last year read, which the next calendar reads again from its first day. */
  let shown: MoonReading = null;
  let scan: AbortController | null = null;
  let pages: AbortController | null = null;
  let slider: ReturnType<typeof wireYearControl> | null = null;
  let sliderWiring: AbortController | null = null;
  let boundsFor: MoonDayCalendar | null = null;

  const thin = wireDayGrid(gridEl, signal, () => {});

  /** Wires the slider again when the calendar changes: its ends are the calendar's years. */
  function wireYear(): void {
    if (boundsFor === state.calendar) return;
    boundsFor = state.calendar;
    sliderWiring?.abort();
    sliderWiring = new AbortController();
    const range = MOON_DAY_RANGES[state.calendar];
    slider = wireYearControl(
      widgetEl,
      el,
      AbortSignal.any([signal, sliderWiring.signal]),
      (year) => {
        state.year = year.trim();
        void draw();
      },
      {
        bounds: lunarYearBoundsAround(
          range,
          Number(state.year) || range.firstWholeYear,
        ),
      },
    );
  }

  function paint(reading: MoonReading): void {
    shown = reading;
    const today = readersDate();
    paintSignalPlates(el("plates"), moonPlates(reading));
    const why = whyText(reading);
    setHtml(
      el("why"),
      reservedText({
        text: why,
        state: why === "" ? "off" : "live",
        samples: WHY_SAMPLES,
        wrap: true,
      }),
    );
    const next = nextText(reading, today);
    setHtml(
      el("next"),
      reservedText({
        text: next,
        state: next === "" ? "off" : "live",
        samples: NEXT_SAMPLES,
        wrap: true,
        format: unbrokenDates,
      }),
    );
    paintDayGrid(gridEl, {
      label: gridLabel(reading),
      rows: gridRows(reading),
      unit: GRID_UNIT,
    });
    thin();
    pages?.abort();
    pages = new AbortController();
    setHtml(el("pager-slot"), moonPager(gridEl.id, reading, today));
    wirePagers(el("pager-slot"), AbortSignal.any([signal, pages.signal]));
    copyEl.setAttribute("text", listText(reading));
    setHtml(
      el("calls-slot"),
      callsFrame(
        printCalls(
          reading === null || reading === "refused" ? [] : reading.calls,
        ),
        CALL_LINES,
        WIDEST_LUNAR_READ,
      ),
    );
    setHtml(el("sentence"), srOnly(summaryOf(reading, today)));
  }

  /** Reads the year in the state; a newer draw or the mount's end stops this one. */
  async function draw(): Promise<void> {
    presetEl.value = matchPreset(state);
    scan?.abort();
    scan = new AbortController();
    const stop = AbortSignal.any([signal, scan.signal]);
    if (!INTEGER.test(state.year)) {
      paint("refused");
      settle(true);
      return;
    }
    settle(false);
    const facts = await moonDayFacts(
      lib,
      { calendar: state.calendar, year: yearNumber(state.year) },
      createSlicer(),
      stop,
    );
    if (facts === null || stop.aborted) return;
    paint(facts);
    settle(true);
  }

  /** While a year is being read the last one stays on screen, dimmed and busy. */
  function settle(done: boolean): void {
    widgetEl.dataset["state"] = done ? "ready" : "scanning";
    frameEl.setAttribute("aria-busy", String(!done));
  }

  function apply(next: MoonDayInput): void {
    state = withYear(lib, next);
    calendarEl.value = state.calendar;
    wireYear();
    slider!.set(state.year);
    void draw();
  }

  /** The days on screen stay: the new calendar's year of the first day shown. */
  function changeCalendar(next: MoonDayCalendar): void {
    const first =
      shown === null || shown === "refused"
        ? undefined
        : shown.months[0]?.first;
    state.calendar = next;
    if (first !== undefined) {
      const read = lib.adapters[next].read(first);
      if (read.kind === "read") state.year = fieldOf(read.fields, "year");
    }
    apply(state);
  }

  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const named = MOON_DAY_PRESETS.find((p) => p.id === presetEl.value);
        if (named !== undefined) apply(presetState(named));
      } else if (e.target === calendarEl) {
        changeCalendar(calendarEl.value as MoonDayCalendar);
      }
    },
    { signal },
  );
  apply(state);

  return { readState: () => state, apply };
}

export const mountMoonDays: MountFn<MoonDayArgs> = calendarToolMount({
  widget: WIDGET_NAME,
  load: loadCalendricalLib,
  isSeeded,
  readArgs,
  permalinkOf,
  setup: setupWidget,
});
