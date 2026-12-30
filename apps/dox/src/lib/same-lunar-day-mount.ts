/**
 * Same Lunar Day Every Month, mountable on its tool page and in the chat rail.
 *
 * The reader picks a calendar and a start date. The tool adds one to twelve months to that date,
 * each time from the start, and shows where each date lands and what the month did to the day
 * number. Every date, code and number is a library call (`same-lunar-day.ts` reads them,
 * `same-lunar-day-view.ts` writes them).
 *
 * The markup is `renderSameLunarDayTemplate`; `mount` finds its parts by id and delegates every
 * listener on the widget with the mount's `signal`. A change paints the chart in place, so the
 * page shown, the lit lane and the focus stay where they are.
 */
import {
  findWidget,
  html,
  paintCodeFrame,
  setHtml,
  srOnly,
  wireDisclosure,
} from "~/widgets/builders";
import {
  paintLanesPager,
  wireLanesPager,
} from "~/widgets/families/calendrical/lanes-pager";
import { paintSignalPlates } from "~/widgets/families/holiday/signal-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import type { GmtRange } from "~/widgets/primitives/range/range";
import { addDays } from "./calendrical-calls";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { printCalls } from "./calendrical-text";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import {
  MAX_CALL_LINES,
  sameLunarDay,
  type SameDayFacts,
} from "./same-lunar-day";
import {
  CUSTOM_PRESET_ID,
  SAME_LUNAR_DAY_PRESETS,
  inputOf,
  isSeeded,
  permalinkOf,
  presetState,
  printedDayId,
  readArgs,
  startText,
  type SameDayState,
  type SameLunarDayArgs,
} from "./same-lunar-day-state";
import { WIDGET_NAME, dayValueText } from "./same-lunar-day-template";
import {
  datesText,
  linkHrefs,
  statusOf,
  stepPages,
  stepPlates,
  stepTable,
} from "./same-lunar-day-view";
import { rowOfStep, stepLanes } from "./same-lunar-day-lanes";
import type { MountFn } from "./widget-mount";
import { setToolLink } from "./widget-ui";
import { readersDate } from "./year-input";

export type { SameLunarDayArgs } from "./same-lunar-day-state";

export { renderSameLunarDayTemplate } from "./same-lunar-day-template";

function setupWidget(
  root: HTMLElement,
  lib: CalendricalLib,
  signal: AbortSignal,
): CalendarToolController<SameDayState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const calendarEl = el<HTMLSelectElement>("calendar");
  const startEl = el<HTMLInputElement>("start");
  const dayEl = el("day").closest<GmtRange>("gmt-range")!;
  const rejectEl = el<HTMLInputElement>("reject");
  const slot = el("lanes-slot");
  const today = readersDate();

  let state: SameDayState = presetState(SAME_LUNAR_DAY_PRESETS[0]!);
  let facts: SameDayFacts | null = null;

  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  /** The step whose page is shown, from the pager's own `data-shown`. */
  const shownStep = (): number => {
    const row = slot.querySelector<HTMLElement>("[data-pager-page][data-shown]")
      ?.dataset["pagerRow"];
    const index = facts?.kind === "ready" ? facts.steps.length : 0;
    for (let step = 0; step < index; step += 1) {
      if (rowOfStep(step) === row) return step;
    }
    return 0;
  };

  /** What follows the shown page: its plates, its calls and the status sentence. */
  function drawStep(): void {
    const step = shownStep();
    paintSignalPlates(el("plates"), stepPlates(facts, step, state.calendar));
    const calls =
      facts?.kind === "ready" ? facts.calls[step]! : (facts?.calls ?? []);
    setHtml(
      el("calls-slot"),
      callsFrame(printCalls([...calls]), MAX_CALL_LINES),
    );
    setHtml(el("sentence"), srOnly(statusOf(facts, step)));
  }

  function draw(): void {
    const input = inputOf(lib, state, today);
    facts = sameLunarDay(lib, input);
    presetEl.value = state.preset;
    calendarEl.value = state.calendar;
    if (startEl.value !== input.start) startEl.value = input.start;
    rejectEl.checked = state.overflow === "reject";
    if (facts.kind === "ready") {
      const { dayOfYear, daysInYear } = facts.start;
      dayEl.max = daysInYear;
      dayEl.formatValue = (day) => dayValueText(day, daysInYear);
      dayEl.value = dayOfYear;
    }
    paintLanesPager(slot, {
      axis: html``,
      lanes: stepLanes(facts),
      pages: stepPages(facts),
    });
    setHtml(el("list"), stepTable(facts));
    paintCodeFrame(el("dates"), datesText(facts));
    const hrefs = linkHrefs(facts, state.calendar);
    el("links")
      .querySelectorAll("a")
      .forEach((a, i) => setToolLink(a, hrefs[i]!));
    drawStep();
  }

  /** A date, calendar or day of the reader's own, which no preset names. */
  function own(change: Partial<SameDayState>): void {
    state = { ...state, preset: CUSTOM_PRESET_ID, ...change };
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === startEl) {
        own({ start: startEl.value });
      } else if (e.target === dayEl && facts?.kind === "ready") {
        const { date, dayOfYear } = facts.start;
        const offset = Number(dayEl.value) - dayOfYear;
        const moved = addDays(lib, date, offset).result;
        // The last lunar year of the range runs past the last date the library writes.
        if (moved !== "") own({ start: moved });
      }
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const named = SAME_LUNAR_DAY_PRESETS.find(
          (p) => p.id === presetEl.value,
        );
        if (named !== undefined) {
          state = presetState(named, state.overflow);
          draw();
        }
      } else if (e.target === calendarEl) {
        // The date on screen stays; only the calendar that reads it changes.
        const start = startText(lib, state, today);
        const calendar = printedDayId(calendarEl.value);
        if (calendar !== undefined) own({ calendar, start });
      } else if (e.target === rejectEl) {
        state = {
          ...state,
          overflow: rejectEl.checked ? "reject" : "constrain",
        };
        draw();
      }
    },
    { signal },
  );

  wireLanesPager(slot, signal);
  const watch = new MutationObserver(drawStep);
  watch.observe(slot, {
    subtree: true,
    attributes: true,
    attributeFilter: ["data-shown"],
  });
  signal.addEventListener("abort", () => watch.disconnect(), { once: true });
  draw();

  return {
    readState: () => state,
    apply(next) {
      state = next;
      draw();
    },
  };
}

export const mountSameLunarDay: MountFn<SameLunarDayArgs> = calendarToolMount({
  widget: WIDGET_NAME,
  load: loadCalendricalLib,
  isSeeded,
  readArgs,
  permalinkOf,
  setup: setupWidget,
});
