/**
 * An anniversary tool, mountable on its tool page and in the chat rail.
 *
 * The reader gives a month, day and first year and reads its ISO date in eight years under every
 * variant of the calendar, then one to four years on. Every date is a library call
 * (`anniversary-dates.ts` reads them, `-view.ts` writes them).
 *
 * The year slider runs round the year shown; a drag draws once a frame, the newest year only, with
 * the slider's ends still.
 */
import { findWidget, setHtml, srOnly } from "~/widgets/builders";
import {
  paintCalendarFields,
  readCalendarFields,
} from "~/widgets/families/calendrical/calendar-date-fields";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  laterChoices,
  type AnniversaryArgs,
  type AnniversaryState,
  type LaterRow,
  type YearsFacts,
} from "./anniversary-dates";
import type { AnniversaryMarkup } from "./anniversary-dates-template";
import type { anniversaryView } from "./anniversary-dates-view";
import {
  boundToolMount,
  wireCalls,
  wirePresetChange,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { printCalls } from "./calendrical-text";
import type { DayLib } from "./day-lib";
import { afterFrames } from "./slides/frames";
import type { MountFn } from "./widget-mount";
import { yearNumber } from "./year-input";

interface AnniversaryMountConfig<
  L extends DayLib,
  V extends string,
  D,
> extends AnniversaryMarkup {
  load(): Promise<L>;
  tool: {
    isSeeded(args: AnniversaryArgs): boolean;
    readArgs(args: AnniversaryArgs): AnniversaryState;
    permalinkOf(state: AnniversaryState): Record<string, string>;
    presetState(id: string): AnniversaryState | undefined;
    matchPreset(state: AnniversaryState): string;
    yearsFacts(lib: L, state: AnniversaryState): YearsFacts | null;
    laterFacts(
      lib: L,
      state: AnniversaryState,
      years: YearsFacts,
    ): readonly LaterRow<V, D>[];
  };
  view: Omit<ReturnType<typeof anniversaryView<D>>, "platesOf"> & {
    platesOf(
      facts: YearsFacts | null,
      loaded: boolean,
      lib?: L,
    ): Parameters<AnniversaryMarkup["plates"]["paint"]>[1];
  };
  summaryOf(
    state: AnniversaryState,
    facts: YearsFacts | null,
    rows: readonly LaterRow<V, D>[] | null,
  ): string;
  linksOf(
    state: AnniversaryState,
    facts: YearsFacts | null,
  ): Parameters<typeof setHtml>[1];
  chart: {
    paint(el: HTMLElement, facts: YearsFacts | null, lib: L): void;
    wire?(el: HTMLElement, signal: AbortSignal): void;
  };
}

function setupWidget<L extends DayLib, V extends string, D>(
  config: AnniversaryMountConfig<L, V, D>,
  root: HTMLElement,
  lib: L,
  signal: AbortSignal,
): CalendarToolController<AnniversaryState> {
  const { tool } = config;
  const { el: widgetEl, part: el } = findWidget(root, config.widget);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const laterEl = el<HTMLSelectElement>("later");
  const overflowEl = el<HTMLSelectElement>("overflow");
  const chart = el("chart");

  let state: AnniversaryState = tool.readArgs({});
  let pending = false;

  wireCalls(widgetEl, signal);
  config.chart.wire?.(chart, signal);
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
    { bounds: config.yearBounds(state.year) },
  );

  /** Draws the state. `fromSlider` keeps the year slider's ends still while it is dragged. */
  function draw(fromSlider = false): void {
    presetEl.value = tool.matchPreset(state);
    if (!fromSlider && !Number.isNaN(yearNumber(state.year))) {
      years.recentre(config.yearBounds(state.year));
    }
    paintCalendarFields(el, state, config.months);
    laterEl.value = String(state.later);
    overflowEl.value = state.overflow;
    const facts = tool.yearsFacts(lib, state);
    const rows = facts && tool.laterFacts(lib, state, facts);
    (config.first?.plates ?? config.plates).paint(
      el("plates"),
      config.view.platesOf(facts, true, lib),
    );
    config.chart.paint(chart, facts, lib);
    config.plates.paint(
      el("later-plates"),
      config.view.laterPlatesOf(rows, true),
    );
    config.datePlates.paint(el("landing"), config.view.landingOf(rows, true));
    setHtml(el("sentence"), srOnly(config.summaryOf(state, facts, rows)));
    setHtml(el("links"), config.linksOf(state, facts));
    const calls = [
      ...(facts?.calls ?? []),
      ...(rows?.flatMap((row) => row.calls.slice(0, 1)) ?? []),
      ...(rows?.flatMap((row) => row.calls.slice(1)) ?? []),
    ];
    setHtml(el("calls-slot"), callsFrame(printCalls(calls), config.callLines));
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
        ...laterChoices(laterEl.value, overflowEl.value, state),
      };
      draw();
    },
    { signal },
  );
  wirePresetChange(widgetEl, presetEl, tool.presetState, apply, signal);
  apply(state);

  return { readState: () => state, apply };
}

export function anniversaryMount<L extends DayLib, V extends string, D>(
  config: AnniversaryMountConfig<L, V, D>,
): MountFn<AnniversaryArgs> {
  return boundToolMount(config, setupWidget);
}
