/**
 * Holy Day Across Three Calendars, mountable on its tool page and in the chat rail.
 *
 * The reader picks a holy day and an ISO year and reads its date in the Khmer, Lao and Thai
 * calendars: three plates, the days apart and one lane per calendar on one axis of ISO months.
 * Every date, weekday, month code and count is a library call; the widget computes none
 * (`holy-day-across-three-calendars.ts` reads them, `-view.ts` writes them).
 *
 * `renderHolyDayTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`. The search for a differing year reads one year a turn under
 * its own controller, chained to the mount's signal.
 */
import {
  HOLY_DAY_PRESETS,
  OTHER_DAY,
  type HolyDayChoice,
} from "~/data/holy-day-across-three-calendars-presets";
import { findWidget, setHtml, srOnly } from "~/widgets/builders";
import {
  paintLanesPager,
  wireLanesPager,
} from "~/widgets/families/calendrical/lanes-pager";
import { SCANNING_TEXT } from "~/widgets/families/calendrical/scan-lanes";
import { paintSignalPlates } from "~/widgets/families/holiday/signal-plates";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import {
  holyDayFacts,
  nextDifferingYear,
  yearStrip,
  type HolyInput,
  type YearStrip,
} from "./holy-day-across-three-calendars";
import {
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type HolyDayArgs,
} from "./holy-day-across-three-calendars-state";
import { WIDGET_NAME } from "./holy-day-across-three-calendars-template";
import {
  NO_DIFFERING_YEAR,
  apartLine,
  datePlates,
  lanesContent,
  summaryOf,
} from "./holy-day-across-three-calendars-view";
import type { MountFn } from "./widget-mount";
import { createSlicer } from "./yield-to-main";
import { readersYear, yearNumber } from "./year-input";

export type { HolyDayArgs } from "./holy-day-across-three-calendars-state";

export { renderHolyDayTemplate } from "./holy-day-across-three-calendars-template";

function setupWidget(
  root: HTMLElement,
  lib: CalendricalLib,
  signal: AbortSignal,
): CalendarToolController<HolyInput> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const dayEl = el<HTMLSelectElement>("day");
  const monthEl = el<HTMLSelectElement>("month-code");
  const dayOfMonthEl = el<HTMLInputElement>("day-of-month");
  const yearEl = el<HTMLInputElement>("year");
  const slot = el("lanes-slot");
  const searchButtons = [el("differ-prev"), el("differ-next")];

  let state: HolyInput = presetState(HOLY_DAY_PRESETS[0]!);
  /** The lanes depend on the year alone, so the last year's days are kept. */
  let strip: { year: string; value: YearStrip | null } | null = null;
  let search: AbortController | null = null;
  /** The search's own line, shown in the sentence's place. */
  let note: string | null = null;

  wireLanesPager(slot, signal);

  function draw(): void {
    presetEl.value = matchPreset(state);
    el("other").hidden = state.day !== OTHER_DAY;
    const facts = holyDayFacts(lib, state);
    if (strip?.year !== state.year) {
      strip = { year: state.year, value: yearStrip(lib, state.year) };
    }
    paintSignalPlates(el("plates"), datePlates(facts));
    setHtml(el("apart"), apartLine(facts, note));
    paintLanesPager(slot, lanesContent(facts, strip.value, state.day));
    setHtml(el("sentence"), srOnly(summaryOf(facts, note)));
  }

  function setSearching(on: boolean): void {
    for (const b of searchButtons) {
      if (on) b.setAttribute("aria-disabled", "true");
      else b.removeAttribute("aria-disabled");
    }
  }

  /** Stops a running search and drops its line. */
  function stopSearch(): void {
    search?.abort();
    search = null;
    note = null;
    setSearching(false);
  }

  /** A control changed: any search is over. */
  function changed(): void {
    stopSearch();
    draw();
  }

  async function findDiffering(direction: 1 | -1): Promise<void> {
    if (search !== null) return;
    const control = new AbortController();
    search = control;
    const stop = AbortSignal.any([signal, control.signal]);
    note = SCANNING_TEXT;
    setSearching(true);
    draw();
    const found = await nextDifferingYear(
      lib,
      state,
      direction,
      createSlicer(),
      stop,
    );
    if (found.kind === "stopped") return;
    search = null;
    setSearching(false);
    note = found.kind === "none" ? NO_DIFFERING_YEAR : null;
    if (found.kind === "found") setYear(String(found.year));
    draw();
  }

  function setYear(year: string): void {
    state.year = year;
    yearEl.value = year;
  }

  /** One year on or back from the typed year, or from the reader's year when it is no number. */
  function step(by: 1 | -1): void {
    const year = yearNumber(state.year);
    setYear(String((Number.isInteger(year) ? year : readersYear()) + by));
    changed();
  }

  function apply(next: HolyInput): void {
    state = { ...next };
    dayEl.value = state.day;
    monthEl.value = state.monthCode;
    dayOfMonthEl.value = state.dayOfMonth;
    yearEl.value = state.year;
    changed();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === yearEl) state.year = yearEl.value.trim();
      else if (e.target === dayOfMonthEl) state.dayOfMonth = dayOfMonthEl.value;
      else return;
      changed();
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const named = HOLY_DAY_PRESETS.find((p) => p.id === presetEl.value);
        if (named !== undefined) apply(presetState(named));
        return;
      }
      if (e.target === dayEl) state.day = dayEl.value as HolyDayChoice;
      else if (e.target === monthEl) state.monthCode = monthEl.value;
      else return;
      changed();
    },
    { signal },
  );
  widgetEl.addEventListener(
    "click",
    (e) => {
      const button = (e.target as Element).closest("button");
      if (button === null) return;
      if (button === el("year-prev")) step(-1);
      else if (button === el("year-next")) step(1);
      else if (button === searchButtons[0]) void findDiffering(-1);
      else if (button === searchButtons[1]) void findDiffering(1);
    },
    { signal },
  );
  apply(readArgs({}));

  return { readState: () => state, apply };
}

export const mountHolyDay: MountFn<HolyDayArgs> = calendarToolMount({
  widget: WIDGET_NAME,
  load: loadCalendricalLib,
  isSeeded,
  readArgs,
  permalinkOf,
  setup: setupWidget,
});
