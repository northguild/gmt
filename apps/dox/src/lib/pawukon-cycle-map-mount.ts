/**
 * The Pawukon Cycle Map, mountable on its tool page and in the chat rail.
 *
 * The reader picks a day and a day of two weeks. The tool draws the 210-day cycle that holds the
 * day, marks every day that falls on both and steps between them. Every date and every place in
 * the cycle is a library call (`pawukon-cycle-map.ts`), and the days of a cycle are read once
 * while the date stays inside it.
 */
import { setHtml, srOnly, wireDisclosure } from "~/widgets/builders";
import {
  paintDayGrid,
  wireDayGrid,
} from "~/widgets/families/calendrical/day-grid";
import { wireMonthStepper } from "~/widgets/families/calendrical/month-stepper";
import { paintDayPlates } from "~/widgets/families/pawukon/day-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import type { GmtRange } from "~/widgets/primitives/range/range";
import { findWidget } from "~/widgets/root";
import { WEEKDAYS } from "~/data/pawukon-names";
import {
  calendarToolMount,
  wirePresetChange,
  type CalendarToolController,
} from "./calendar-tool-mount";
import {
  MAX_CALL_LINES,
  callText,
  cycleReader,
  isSeeded,
  matchPreset,
  matchesOf,
  permalinkOf,
  presetState,
  readArgs,
  stepMatch,
  type CycleFacts,
  type CycleMapArgs,
  type CycleMapState,
} from "./pawukon-cycle-map";
import { WIDGET_NAME } from "./pawukon-cycle-map-template";
import {
  countLine,
  dayValueText,
  gridLabel,
  gridRows,
  sentenceOf,
  shownLine,
} from "./pawukon-cycle-map-view";
import { loadPawukonLib, type PawukonLib } from "./pawukon-lib";
import { encodeWidgetPermalink } from "./widget-permalink";
import type { MountFn } from "./widget-mount";
import { setToolLink } from "./widget-ui";
import { readersDate } from "./year-input";

export type { CycleMapArgs } from "./pawukon-cycle-map";
export { renderPawukonCycleMapTemplate } from "./pawukon-cycle-map-template";

function setupWidget(
  root: HTMLElement,
  lib: PawukonLib,
  signal: AbortSignal,
  today: string,
): CalendarToolController<CycleMapState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const daySlider = el("day").closest<GmtRange>("gmt-range")!;
  const sliderInput = el<HTMLInputElement>("day");
  const firstEl = el<HTMLSelectElement>("first");
  const secondEl = el<HTMLSelectElement>("second");
  const matchButtons = [
    { button: el("match-previous"), by: -1 as const },
    { button: el("match-next"), by: 1 as const },
  ];
  const gridEl = el("grid");
  const weeksLink = widgetEl.querySelector<HTMLElement>(
    `a[href*="ten-weeks-side-by-side"]`,
  );

  const read = cycleReader(lib);
  let state = readArgs({}, today);
  let facts: CycleFacts | null = null;

  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });
  const paintStepper = wireMonthStepper(
    widgetEl,
    signal,
    (date) => apply({ ...state, date }),
    (date, months) => lib.calendar.addDate(date, { months }),
  );
  const thin = wireDayGrid(gridEl, signal, (row, column) => {
    const weekday = WEEKDAYS.entries[row]!.code;
    const found = facts?.days.find(
      (d) => d.day.dayOfWeek === weekday && d.day.wuku === column + 1,
    );
    if (found !== undefined) apply({ ...state, date: found.date });
  });

  /** The date the match button steps to, or `""`. */
  const matchFrom = (by: -1 | 1): string =>
    facts?.day
      ? stepMatch(matchesOf(facts.days, state), facts.day.day, by)
      : "";

  function draw(): void {
    const next = read(state.date);
    facts = next;
    presetEl.value = matchPreset(state, today);
    paintStepper(state.date);
    firstEl.value = state.first;
    secondEl.value = state.second;
    if (next.day !== null) {
      const { days } = next;
      daySlider.formatValue = (n) => `Day ${days[n]?.day.day ?? ""}`;
      daySlider.max = days.length - 1;
      daySlider.ends = [String(days[0]!.day.day), String(days.at(-1)!.day.day)];
      daySlider.value = days.findIndex((d) => d.date === state.date);
    }
    sliderInput.setAttribute("aria-valuetext", dayValueText(next));
    for (const { button, by } of matchButtons) {
      button.setAttribute("aria-disabled", String(matchFrom(by) === ""));
    }
    paintDayPlates(el("plates"), next.day);
    setToolLink(
      weeksLink,
      next.day === null
        ? null
        : encodeWidgetPermalink("ten-weeks-side-by-side", { date: state.date }),
    );
    setHtml(el("count"), countLine(next, state));
    paintDayGrid(gridEl, {
      label: gridLabel(next, state),
      rows: gridRows(next, state),
      unit: "wuku",
    });
    thin();
    setHtml(el("shown"), shownLine(next));
    setHtml(el("sentence"), srOnly(sentenceOf(next, state)));
    setHtml(
      el("calls-slot"),
      callsFrame(callText(next, state), MAX_CALL_LINES),
    );
  }

  function apply(next: CycleMapState): void {
    state = next;
    draw();
  }

  for (const { button, by } of matchButtons) {
    button.addEventListener(
      "click",
      () => {
        const date = matchFrom(by);
        if (date !== "") apply({ ...state, date });
      },
      { signal },
    );
  }
  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target !== daySlider) return;
      const date = facts?.days[daySlider.value]?.date;
      if (date !== undefined) apply({ ...state, date });
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === firstEl) apply({ ...state, first: firstEl.value });
      else if (e.target === secondEl) {
        apply({ ...state, second: secondEl.value });
      }
    },
    { signal },
  );
  wirePresetChange(
    widgetEl,
    presetEl,
    (value) => presetState(value, today),
    apply,
    signal,
  );
  apply(state);

  return { readState: () => state, apply };
}

export const mountPawukonCycleMap: MountFn<CycleMapArgs> = calendarToolMount({
  widget: WIDGET_NAME,
  load: loadPawukonLib,
  isSeeded,
  readArgs: (args: CycleMapArgs) => readArgs(args, readersDate()),
  permalinkOf,
  setup: (root: HTMLElement, lib: PawukonLib, signal: AbortSignal) =>
    setupWidget(root, lib, signal, readersDate()),
});
