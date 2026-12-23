/**
 * Buddhist Year Check, mountable on its tool page and in the chat rail.
 *
 * The reader picks a day and reads its Buddhist year number in Cambodia, Laos and Thailand and in
 * the software calendar `buddhist`, with one lane per calendar over the day's ISO year. Every date
 * and number is a library call (`buddhist-year-check.ts` reads them, `-view.ts` writes them).
 *
 * The plates are drawn at once. The year's days are read in slices under their own controller,
 * chained to the mount's signal, and only when the ISO year changes, so a drag inside one year
 * moves the chosen day and nothing is read again. The change buttons wait for that read.
 */
import { BUDDHIST_YEAR_PRESETS } from "~/data/buddhist-year-check-presets";
import { findWidget, setHtml, srOnly } from "~/widgets/builders";
import {
  paintLanesPager,
  wireLanesPager,
} from "~/widgets/families/calendrical/lanes-pager";
import {
  SCANNING_TEXT,
  scannedText,
} from "~/widgets/families/calendrical/scan-lanes";
import { paintSignalPlates } from "~/widgets/families/holiday/signal-plates";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import type { GmtRange } from "~/widgets/primitives/range/range";
import {
  buddhistYearFacts,
  buddhistYearRuns,
  changeFrom,
  loadBuddhistLib,
  nextChange,
  yearWindow,
  type BuddhistLib,
  type BuddhistYearRuns,
  type YearChange,
} from "./buddhist-year-check";
import {
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type BuddhistYearArgs,
  type BuddhistYearState,
} from "./buddhist-year-check-state";
import { WIDGET_NAME } from "./buddhist-year-check-template";
import {
  changeLines,
  lanesContent,
  summaryOf,
  yearPlates,
} from "./buddhist-year-check-view";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import type { IsoDayWindow } from "./iso-day-window";
import type { MountFn } from "./widget-mount";
import { createSlicer } from "./yield-to-main";
import { INTEGER, isoDateOfYear, yearNumber } from "./year-input";

export type { BuddhistYearArgs } from "./buddhist-year-check-state";

export { renderBuddhistYearTemplate } from "./buddhist-year-check-template";

function setupWidget(
  root: HTMLElement,
  lib: BuddhistLib,
  signal: AbortSignal,
): CalendarToolController<BuddhistYearState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const dateEl = el<HTMLInputElement>("date");
  const yearEl = el<HTMLInputElement>("year");
  const dayEl = el<HTMLInputElement>("day");
  const daySlider = el("day-slider").closest<GmtRange>("gmt-range")!;
  const slot = el("lanes-slot");
  const changeButtons = [el("change-prev"), el("change-next")];

  let state: BuddhistYearState = presetState(BUDDHIST_YEAR_PRESETS[0]!);
  /** The days of the ISO year the controls point into, kept until the year changes. */
  let days: { year: number; window: IsoDayWindow } | null = null;
  let read: BuddhistYearRuns | null = null;
  let scan: { year: number; control: AbortController } | null = null;

  wireLanesPager(slot, signal);

  function setReady(ready: boolean): void {
    slot.dataset.state = ready ? "ready" : "scanning";
    for (const b of changeButtons) {
      if (ready) b.removeAttribute("aria-disabled");
      else b.setAttribute("aria-disabled", "true");
    }
  }

  function stopScan(): void {
    scan?.control.abort();
    scan = null;
  }

  /** The read year is on screen and the change buttons work. */
  function showRead(year: number): void {
    el("scan").textContent = scannedText({ min: year, max: year });
    setReady(true);
  }

  /** Reads a year into `read`; `false` when another read or the mount's end stopped it. */
  async function readYear(year: number): Promise<boolean> {
    stopScan();
    const control = new AbortController();
    scan = { year, control };
    setReady(false);
    el("scan").textContent = SCANNING_TEXT;
    const result = await buddhistYearRuns(
      lib,
      year,
      createSlicer(),
      AbortSignal.any([signal, control.signal]),
    );
    if (result === null) return false;
    scan = null;
    read = result;
    showRead(year);
    return true;
  }

  function draw(): void {
    presetEl.value = matchPreset(state);
    const facts = buddhistYearFacts(lib, state.date);
    if (facts.kind === "ready") {
      const year = Number(lib.plain.parseYearFromDate(state.date));
      if (days?.year !== year) {
        days = { year, window: yearWindow(lib, year) };
      }
      if (read?.year === year) {
        // A read of another year, started before the reader came back, is over.
        if (scan !== null) {
          stopScan();
          showRead(year);
        }
      } else if (scan?.year !== year) {
        void readYear(year).then((done) => {
          if (done) draw();
        });
      }
      const { dates } = days.window;
      const day = dates.indexOf(state.date) + 1;
      if (day > 0) {
        daySlider.max = dates.length;
        daySlider.ends = ["1", String(dates.length)];
        daySlider.formatValue = (n) => `Day ${n}, ${dates[n - 1]}`;
        daySlider.value = day;
        dayEl.max = String(dates.length);
        if (dayEl.value !== String(day)) dayEl.value = String(day);
        if (yearNumber(yearEl.value) !== year) yearEl.value = String(year);
      }
    }
    // Until the new year is read, the last one is not drawn for this day.
    const shown =
      facts.kind === "ready" && read?.year !== days?.year ? null : read;
    const next =
      facts.kind === "ready" && shown !== null
        ? (nextChange(lib, shown, facts.date) ?? null)
        : null;
    paintSignalPlates(el("plates"), yearPlates(facts));
    setHtml(el("lines"), changeLines(facts, next));
    paintLanesPager(slot, lanesContent(lib, facts, shown));
    setHtml(el("sentence"), srOnly(summaryOf(facts, next)));
  }

  function apply(next: BuddhistYearState): void {
    state = { ...next };
    if (dateEl.value !== state.date) dateEl.value = state.date;
    draw();
  }

  /** The same month and day in another year; 29 February becomes 28 where the year has none. */
  function moveToYear(year: number): void {
    const monthDay = state.date.slice(-5);
    const same = isoDateOfYear(year, monthDay);
    apply({
      date: lib.calendar.isValidDate(same)
        ? same
        : isoDateOfYear(year, "02-28"),
    });
  }

  function typedDay(text: string): void {
    const date = INTEGER.test(text)
      ? days?.window.dates[Number(text) - 1]
      : undefined;
    apply({ date: date ?? "" });
  }

  /** To the next or previous day on which a number changes, reading the neighbour year if need be. */
  async function toChange(direction: 1 | -1): Promise<void> {
    if (slot.dataset.state !== "ready" || read === null) return;
    let found: YearChange | undefined = changeFrom(read, state.date, direction);
    if (found === undefined) {
      const year = read.year + direction;
      if (!(await readYear(year))) return;
      found = read.changes.at(direction === 1 ? 0 : -1);
    }
    if (found !== undefined) apply({ date: found.iso });
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === daySlider) {
        const date = days?.window.dates[daySlider.value - 1];
        if (date !== undefined) apply({ date });
      } else if (e.target === dateEl) {
        apply({ date: dateEl.value.trim() });
      } else if (e.target === dayEl) {
        typedDay(dayEl.value.trim());
      } else if (e.target === yearEl) {
        const year = yearNumber(yearEl.value.trim());
        if (Number.isInteger(year) && days !== null) moveToYear(year);
      }
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target !== presetEl) return;
      const named = BUDDHIST_YEAR_PRESETS.find((p) => p.id === presetEl.value);
      if (named !== undefined) apply(presetState(named));
    },
    { signal },
  );
  widgetEl.addEventListener(
    "click",
    (e) => {
      const button = (e.target as Element).closest("button");
      if (button === null || days === null) return;
      if (button === el("year-prev")) moveToYear(days.year - 1);
      else if (button === el("year-next")) moveToYear(days.year + 1);
      else if (button === changeButtons[0]) void toChange(-1);
      else if (button === changeButtons[1]) void toChange(1);
    },
    { signal },
  );
  apply(readArgs({}));

  return { readState: () => state, apply };
}

export const mountBuddhistYear: MountFn<BuddhistYearArgs> = calendarToolMount({
  widget: WIDGET_NAME,
  load: loadBuddhistLib,
  isSeeded,
  readArgs,
  permalinkOf,
  setup: setupWidget,
});
