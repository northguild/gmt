/**
 * Waxing and Waning Dates, mountable on its tool page and in the chat rail.
 *
 * The reader writes a day by its fortnight (a lunar year, a month, waxing or waning, a fortnight
 * day) and reads its ISO date, or gives an ISO date and reads how it is written. The tool draws the
 * month as a waxing row and a waning row, marks the day and the full and new moons, and prints the
 * calls. Every date, phase and day count is a library call; the widget computes none
 * (`waxing-and-waning-dates.ts` reads them, `-view.ts` writes them).
 *
 * `renderWaxingAndWaningDatesTemplate` (`-template.ts`) writes the markup; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`.
 */
import type { FortnightCalendarId } from "~/data/fortnight-calendars";
import { BURMESE_RANGE } from "~/data/burmese-calendar";
import {
  paintDayGrid,
  wireDayGrid,
} from "~/widgets/families/calendrical/day-grid";
import {
  findWidget,
  selectOptions,
  setHtml,
  srOnly,
  wireDisclosure,
} from "~/widgets/builders";
import {
  paintSignalPlates,
  signalPlates,
} from "~/widgets/families/holiday/signal-plates";
import { monthCodeOptions } from "~/widgets/families/yearly/calendar-fields";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { printCalls } from "./calendrical-text";
import { fieldOf } from "./calendrical-calls";
import { halfOf } from "./fortnight-month";
import { calendricalReader } from "./lunar-reader";
import {
  MAX_CALL_LINES,
  fortnightFacts,
  type FortnightFacts,
} from "./waxing-and-waning-dates";
import {
  FORTNIGHT_PRESETS,
  inputOf,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type FortnightState,
  type WaxingAndWaningDatesArgs,
} from "./waxing-and-waning-dates-state";
import {
  DIAL_UNIT,
  HALVES,
  dayPlates,
  dialLabel,
  dialOf,
  dialRows,
  holyDayNote,
  linksOf,
  noteLine,
  plateGhosts,
  sentenceOf,
} from "./waxing-and-waning-dates-view";
import {
  WIDGET_NAME,
  boundsOf,
  calendarOf,
} from "./waxing-and-waning-dates-template";
import type { MountFn } from "./widget-mount";
import { yearNumber } from "./year-input";

export type { WaxingAndWaningDatesArgs } from "./waxing-and-waning-dates-state";
export { renderWaxingAndWaningDatesTemplate } from "./waxing-and-waning-dates-template";

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function setupWidget(
  root: HTMLElement,
  lib: CalendricalLib,
  signal: AbortSignal,
): CalendarToolController<FortnightState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const fromEl = el<HTMLSelectElement>("from");
  const monthEl = el<HTMLSelectElement>("month");
  const halfEl = el<HTMLSelectElement>("half");
  const dayEl = el<HTMLInputElement>("fortnight-day");
  const dateEl = el<HTMLInputElement>("date");
  const dialEl = el("dial");
  const sets = widgetEl.querySelectorAll<HTMLElement>("[data-set]");

  const ghosts = plateGhosts(lib);
  setHtml(el("plates"), signalPlates(dayPlates(null, ghosts)));

  let state: FortnightState = presetState(FORTNIGHT_PRESETS[0]!);
  let lastFacts: FortnightFacts | null = null;
  /** The month codes of the last year the library placed months in; a year it does not read keeps them. */
  let codes: readonly string[] = [];
  let codesOf = "";
  const calendarEl = el<HTMLSelectElement>("calendar");
  const yearLabelEl = el<HTMLInputElement>("year").labels![0]!;

  /** Offers the months of the year in the state, when the library reads that year. */
  function refreshMonths(): void {
    const year = yearNumber(state.year);
    const key = `${state.calendar} ${year}`;
    if (Number.isInteger(year) && key !== codesOf) {
      const months = calendricalReader(
        state.calendar,
        lib.adapters[state.calendar],
        lib.plain,
      ).months(year, []);
      if (months.length > 0) {
        codes = months.map((m) => m.code);
        codesOf = key;
      }
    }
    setHtml(
      monthEl,
      selectOptions(monthCodeOptions(codes, state.monthCode), state.monthCode),
    );
  }

  let yearInput: ReturnType<typeof wireYearControl> | null = null;
  let yearWiring: AbortController | null = null;
  let boundsFor: FortnightCalendarId | null = null;
  /** Wires the slider again when the calendar changes: its ends are the calendar's years. */
  function wireYear(): void {
    if (boundsFor === state.calendar) return;
    boundsFor = state.calendar;
    yearWiring?.abort();
    yearWiring = new AbortController();
    yearLabelEl.textContent = calendarOf(state.calendar).yearLabel;
    yearInput = wireYearControl(
      widgetEl,
      el,
      AbortSignal.any([signal, yearWiring.signal]),
      (year) => {
        state.year = year;
        refreshMonths();
        draw();
      },
      { bounds: boundsOf(state) },
    );
  }
  /** Keeps the ISO date on screen and writes it as the new calendar reads it. */
  function changeCalendar(next: FortnightCalendarId): void {
    const iso = lastFacts?.kind === "found" ? lastFacts.iso : state.date;
    state.calendar = next;
    if (iso !== "") {
      state.date = iso;
      const read = lib.adapters[next].read(iso);
      if (read.kind === "read") {
        const half = halfOf(fieldOf(read.fields, "moonPhase"));
        state.year = fieldOf(read.fields, "year");
        state.monthCode = fieldOf(read.fields, "monthCode");
        state.half = half ?? state.half;
        state.fortnightDay = fieldOf(read.fields, "fortnightDay");
      } else {
        // The new calendar has no date for it, which the ISO direction says.
        state.from = "iso";
      }
    }
    apply(state);
  }
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  // A press on a day of the dial writes that day into the active input set.
  const thin = wireDayGrid(dialEl, signal, (row, column) => {
    const half = HALVES[row]?.half;
    if (half === undefined) return;
    const hit = dialOf(lastFacts)?.days.find(
      (d) => d.fortnightDay === column + 1 && halfOf(d.moonPhase) === half,
    );
    if (hit === undefined) return;
    if (state.from === "iso") {
      state.date = hit.iso;
      dateEl.value = hit.iso;
    } else {
      state.half = half;
      state.fortnightDay = String(hit.fortnightDay);
      halfEl.value = half;
      dayEl.value = state.fortnightDay;
    }
    draw();
  });

  function draw(): void {
    presetEl.value = matchPreset(state);
    for (const set of sets) {
      const active = set.dataset["set"] === state.from;
      set.dataset["active"] = String(active);
      set.toggleAttribute("inert", !active);
    }
    const facts = fortnightFacts(lib, inputOf(state));
    paintSignalPlates(el("plates"), dayPlates(facts, ghosts));
    setHtml(el("note"), noteLine(facts, ghosts, state.monthCode));
    paintDayGrid(dialEl, {
      label: dialLabel(facts),
      rows: dialRows(facts),
      unit: DIAL_UNIT,
    });
    thin();
    lastFacts = facts;
    setHtml(el("links"), linksOf(facts));
    setHtml(
      el("calls-slot"),
      callsFrame(printCalls(facts.calls), MAX_CALL_LINES),
    );
    setHtml(el("holy"), holyDayNote(state.calendar));
    setHtml(el("sentence"), srOnly(sentenceOf(facts, state.calendar)));
  }

  function apply(next: FortnightState): void {
    state = next;
    calendarEl.value = state.calendar;
    wireYear();
    yearInput!.set(state.year);
    refreshMonths();
    fromEl.value = state.from;
    halfEl.value = state.half;
    dayEl.value = state.fortnightDay;
    dateEl.value = state.date;
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === dayEl) state.fortnightDay = dayEl.value;
      else if (e.target === dateEl) state.date = dateEl.value;
      else return;
      draw();
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const chosen = FORTNIGHT_PRESETS.find((p) => p.id === presetEl.value);
        if (chosen) apply(presetState(chosen));
      } else if (e.target === calendarEl) {
        changeCalendar(calendarOf(calendarEl.value as FortnightCalendarId).id);
      } else if (e.target === fromEl) {
        state.from = fromEl.value === "iso" ? "iso" : "fortnight";
        draw();
      } else if (e.target === monthEl) {
        state.monthCode = monthEl.value;
        draw();
      } else if (e.target === halfEl) {
        state.half = halfEl.value === "waning" ? "waning" : "waxing";
        draw();
      }
    },
    { signal },
  );
  apply(state);

  return { readState: () => state, apply };
}

export const mountWaxingAndWaningDates: MountFn<WaxingAndWaningDatesArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadCalendricalLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
