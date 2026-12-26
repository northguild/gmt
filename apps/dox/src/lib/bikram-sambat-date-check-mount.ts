/**
 * The Bikram Sambat Date Check, mountable on its tool page and in the chat rail.
 *
 * The reader gives a date on one side, Bikram Sambat or ISO, and the other side shows the answer
 * (`bikram-sambat-date-check.ts` reads it, `-view.ts` writes it). The field the reader is editing
 * is never rewritten, and the grid keeps its year when the input names none, so nothing moves.
 */
import { findWidget, setHtml } from "~/widgets/builders";
import { wireDisclosure } from "~/widgets/builders/disclosure";
import { wireLanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { showPagerRow } from "~/widgets/builders/pager";
import {
  paintCalendarFields,
  readCalendarFields,
} from "~/widgets/families/calendrical/calendar-date-fields";
import {
  paintDayGrid,
  wireDayGrid,
} from "~/widgets/families/calendrical/day-grid";
import { paintLanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  bikramFacts,
  FIRST_YEAR_SHOWN,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  YEAR_BOUNDS,
  type BikramSambatDateCheckArgs,
  type BikramState,
} from "./bikram-sambat-date-check";
import {
  CALLS_LINES,
  MONTH_CHOICES,
  WIDGET_NAME,
} from "./bikram-sambat-date-check-template";
import { bandRow, lanesContent } from "./bikram-sambat-date-check-chart";
import {
  bikramPlates,
  captionLine,
  evidenceLine,
  gridOptions,
  platesOf,
  publishedSlot,
  untilSlot,
} from "./bikram-sambat-date-check-view";
import { loadBikramSambatLib, type BikramSambatLib } from "./bikram-sambat-lib";
import {
  calendarToolMount,
  wirePresetChange,
  type CalendarToolController,
} from "./calendar-tool-mount";
import type { MountFn } from "./widget-mount";

export type { BikramSambatDateCheckArgs } from "./bikram-sambat-date-check";
export { renderBikramSambatDateCheckTemplate } from "./bikram-sambat-date-check-template";

function setupWidget(
  root: HTMLElement,
  lib: BikramSambatLib,
  signal: AbortSignal,
): CalendarToolController<BikramState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const dateEl = el<HTMLInputElement>("date");
  const untilEl = el<HTMLInputElement>("until");
  const gridEl = el("grid");
  const chart = el("chart");

  let state: BikramState = readArgs({});
  let shownYear = FIRST_YEAR_SHOWN;
  let shownBand = "";

  // Two disclosures, each named: `wireResults` wires only the first one in the widget.
  for (const toggle of ["starts", "calls-toggle"]) {
    wireDisclosure(el(toggle).parentElement!, { signal });
  }
  wireLanesPager(chart, signal);
  const years = wireYearControl(
    widgetEl,
    el,
    signal,
    () => apply(fromFields()),
    { bounds: YEAR_BOUNDS },
  );
  const thin = wireDayGrid(gridEl, signal, (row, column) =>
    apply({
      ...fromFields(),
      year: String(shownYear),
      month: MONTH_CHOICES[row]!.code,
      day: String(column + 1),
    }),
  );

  /** The Bikram Sambat date the controls hold, as the source. */
  function fromFields(): BikramState {
    const { year, monthCode, day } = readCalendarFields(el);
    return {
      source: "bs",
      year,
      month: monthCode,
      day,
      date: "",
      until: untilEl.value,
    };
  }

  function draw(): void {
    presetEl.value = matchPreset(state);
    const facts = bikramFacts(lib, state, shownYear);
    shownYear = facts.year;
    const bs =
      state.source === "bs"
        ? { year: state.year, monthCode: state.month, day: state.day }
        : {
            year: String(facts.date?.year ?? ""),
            monthCode: facts.date?.monthCode ?? state.month,
            day: String(facts.date?.day ?? ""),
          };
    years.set(bs.year);
    paintCalendarFields(el, bs, MONTH_CHOICES);
    const date = state.source === "iso" ? state.date : facts.iso;
    if (dateEl.value !== date) dateEl.value = date;
    if (untilEl.value !== state.until) untilEl.value = state.until;

    bikramPlates.paint(el("plates"), platesOf(facts));
    setHtml(el("evidence"), evidenceLine(facts));
    setHtml(el("published"), publishedSlot(facts));
    setHtml(el("caption"), captionLine(facts));
    paintDayGrid(gridEl, gridOptions(facts));
    thin();
    setHtml(el("years"), untilSlot(facts));

    const about =
      facts.answer.kind === "no-such-day"
        ? facts.answer.year
        : (facts.date?.year ?? null);
    paintLanesPager(chart, lanesContent(about, el("lanes").id));
    const row = facts.band === null ? shownBand : bandRow(facts.band);
    if (row !== shownBand) showPagerRow(chart, row);
    shownBand = row;
    setHtml(el("calls-slot"), callsFrame(facts.calls, CALLS_LINES));
  }

  function apply(next: BikramState): void {
    state = next;
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === dateEl) {
        apply({
          source: "iso",
          year: "",
          month: state.month,
          day: "",
          date: dateEl.value,
          until: untilEl.value,
        });
      } else if (e.target === untilEl) {
        apply({ ...state, until: untilEl.value });
      } else if (e.target === el("month") || e.target === el("day")) {
        apply(fromFields());
      }
    },
    { signal },
  );
  wirePresetChange(widgetEl, presetEl, presetState, apply, signal);
  apply(state);

  return { readState: () => state, apply };
}

export const mountBikramSambatDateCheck: MountFn<BikramSambatDateCheckArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadBikramSambatLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
