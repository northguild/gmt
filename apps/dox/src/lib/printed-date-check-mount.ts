/**
 * A printed date check, mountable on its tool page and in the chat rail.
 *
 * The reader gives a date as a paper prints it and, if it has one, the ISO date beside it. Every
 * date is a library call (`printed-date-check.ts` reads them, `-view.ts` writes them). The strip
 * keeps its last days when no variant has the day, so nothing moves.
 */
import { findWidget, setHtml } from "~/widgets/builders";
import {
  paintCalendarFields,
  readCalendarFields,
} from "~/widgets/families/calendrical/calendar-date-fields";
import { paintLanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  boundToolMount,
  wirePresetChange,
  wireResults,
  type CalendarToolController,
} from "./calendar-tool-mount";
import type { DayLib } from "./day-lib";
import type { IsoDayWindow } from "./iso-day-window";
import type { PrintedArgs, PrintedState } from "./printed-date-check";
import { dateError, type PrintedMarkup } from "./printed-date-check-template";
import type { MountFn } from "./widget-mount";

interface PrintedMountConfig<
  L extends DayLib,
  Facts,
> extends PrintedMarkup<Facts> {
  load(): Promise<L>;
  tool: {
    isSeeded(args: PrintedArgs): boolean;
    readArgs(args: PrintedArgs): PrintedState;
    permalinkOf(state: PrintedState): Record<string, string>;
    presetState(id: string): PrintedState | undefined;
    matchPreset(state: PrintedState): string;
    facts(lib: L, state: PrintedState, last: IsoDayWindow | null): Facts;
  };
}

function setupWidget<
  L extends DayLib,
  Facts extends {
    strip: { window: IsoDayWindow } | null;
    refusedDate: boolean;
    calls: string;
  },
>(
  config: PrintedMountConfig<L, Facts>,
  root: HTMLElement,
  lib: L,
  signal: AbortSignal,
): CalendarToolController<PrintedState> {
  const { tool } = config;
  const { el: widgetEl, part: el } = findWidget(root, config.widget);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const dateEl = el<HTMLInputElement>("date");
  const chart = el("chart");

  let state: PrintedState = tool.readArgs({});
  let shownDays: IsoDayWindow | null = null;

  const dayLabel = (iso: string): string =>
    lib.calendar.formatDate(iso, "en", { month: "short", day: "numeric" });

  wireResults(widgetEl, chart, signal);

  function draw(): void {
    presetEl.value = tool.matchPreset(state);
    paintCalendarFields(el, state, config.months);
    if (dateEl.value !== state.date) dateEl.value = state.date;
    const facts = tool.facts(lib, state, shownDays);
    shownDays = facts.strip?.window ?? shownDays;
    if (facts.refusedDate) dateEl.setAttribute("aria-invalid", "true");
    else dateEl.removeAttribute("aria-invalid");
    setHtml(el("date-error"), dateError(facts.refusedDate));
    config.plates.paint(el("plates"), config.view.platesOf(facts));
    setHtml(el("answer"), config.view.answerLine(facts));
    paintLanesPager(chart, config.view.lanesContent(facts, dayLabel));
    setHtml(el("links"), config.linksOf(facts));
    setHtml(el("calls-slot"), callsFrame(facts.calls, config.callLines));
  }

  function apply(next: PrintedState): void {
    state = next;
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === presetEl) return;
      apply({ ...readCalendarFields(el), date: dateEl.value });
    },
    { signal },
  );
  wirePresetChange(widgetEl, presetEl, tool.presetState, apply, signal);
  apply(state);

  return { readState: () => state, apply };
}

export function printedDateMount<
  L extends DayLib,
  Facts extends {
    strip: { window: IsoDayWindow } | null;
    refusedDate: boolean;
    calls: string;
  },
>(config: PrintedMountConfig<L, Facts>): MountFn<PrintedArgs> {
  return boundToolMount(config, setupWidget);
}
