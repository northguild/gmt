/**
 * Waxing and Waning Dates, mountable on its tool page and in the chat rail.
 *
 * The reader writes a day by its fortnight (a lunar year, a month, waxing or waning, a fortnight
 * day) and reads its ISO date, or gives an ISO date and reads how it is written. The tool draws the
 * month as a waxing row and a waning row, marks the day and the full and new moons, and prints the
 * calls. Every date, phase and day count is a library call; the widget computes none
 * (`waxing-and-waning-dates.ts` reads them, `-view.ts` writes them).
 *
 * `renderWaxingAndWaningDatesTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`.
 */
import { BURMESE_RANGE } from "~/data/burmese-calendar";
import {
  paintDayGrid,
  wireDayGrid,
} from "~/widgets/families/calendrical/day-grid";
import {
  dateInput,
  field,
  findWidget,
  html,
  idScope,
  section,
  select,
  selectOptions,
  setHtml,
  srOnly,
  textInput,
  widget,
  wireDisclosure,
  type SafeHtml,
  type SelectOption,
} from "~/widgets/builders";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import {
  paintSignalPlates,
  signalPlates,
} from "~/widgets/families/holiday/signal-plates";
import {
  monthCodeOptions,
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import {
  callsFrame,
  callsSection,
} from "~/widgets/families/yearly/calls-frame";
import {
  wireYearControl,
  yearControl,
} from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import styles from "~/widgets/tools/waxing-and-waning-dates.module.css";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { yearBoundsAround } from "./calendar-year-bounds";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { printCalls } from "./calendrical-text";
import { calendricalReader } from "./lunar-reader";
import {
  MAX_CALL_LINES,
  fortnightFacts,
  halfOf,
  type FortnightFacts,
} from "./waxing-and-waning-dates";
import {
  CUSTOM_PRESET_ID,
  FORTNIGHT_PRESETS,
  inputOf,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type Direction,
  type FortnightState,
  type WaxingAndWaningDatesArgs,
} from "./waxing-and-waning-dates-state";
import {
  BLANK_GHOSTS,
  DIAL_UNIT,
  HALVES,
  dayPlates,
  dialLabel,
  dialOf,
  dialRows,
  linksOf,
  monthDial,
  noteLine,
  plateGhosts,
  sentenceOf,
} from "./waxing-and-waning-dates-view";
import type { MountFn } from "./widget-mount";
import { yearNumber } from "./year-input";

export type { WaxingAndWaningDatesArgs } from "./waxing-and-waning-dates-state";

const WIDGET_NAME = "waxing-and-waning-dates";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, FORTNIGHT_PRESETS);

const FIRST_STATE = presetState(FORTNIGHT_PRESETS[0]!);
/** The slider's ends before the library has said anything: around the first preset's year. */
const FIRST_BOUNDS = yearBoundsAround(
  BURMESE_RANGE,
  yearNumber(FIRST_STATE.year),
);

const DIRECTIONS: readonly { value: Direction; label: string }[] = [
  { value: "fortnight", label: "From the fortnight" },
  { value: "iso", label: "From an ISO date" },
];
const HALF_OPTIONS: readonly SelectOption[] = HALVES.map(({ half, label }) => ({
  value: half,
  label,
}));

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

const setAttrs = (active: boolean): SafeHtml =>
  html`data-active="${String(active)}" ${active ? "" : html`inert`}`;

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows
 * the first preset. The plates and the dial are drawn with no reading here, without the library;
 * `mount` draws every result.
 */
export function renderWaxingAndWaningDatesTemplate(
  idPrefix: string,
  args: WaxingAndWaningDatesArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);

  const inputs = section(
    { id: id("input"), heading: "1. A day, written two ways", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: matchPreset(state),
      options: PRESET_OPTIONS,
    })}${field({
      id: id("from"),
      label: "Direction",
      control: ({ id: cid }) =>
        select({ id: cid, options: DIRECTIONS, value: state.from }),
    })}<div class="${styles.stack}"
      ><div class="${styles.set}" data-set="fortnight" ${setAttrs(state.from === "fortnight")}
        >${yearControl({
          id,
          label: "Lunar year (ME)",
          sliderLabel: "Year slider",
          year: state.year,
          bounds: FIRST_BOUNDS,
        })}${field({
          id: id("month"),
          label: "Month code",
          control: ({ id: cid }) =>
            select({
              id: cid,
              options: monthCodeOptions([], state.monthCode),
              value: state.monthCode,
            }),
        })}${field({
          id: id("half"),
          label: "Half",
          control: ({ id: cid }) =>
            select({ id: cid, options: HALF_OPTIONS, value: state.half }),
        })}${field({
          id: id("fortnight-day"),
          label: "Fortnight day",
          control: ({ id: cid }) =>
            textInput({
              id: cid,
              value: state.fortnightDay,
              inputMode: "numeric",
              autocomplete: "off",
              spellcheck: false,
            }),
        })}</div
      ><div class="${styles.set}" data-set="iso" ${setAttrs(state.from === "iso")}
        >${field({
          id: id("date"),
          label: "ISO date",
          control: ({ id: cid }) => dateInput({ id: cid, value: state.date }),
        })}</div
      ></div
    ></div>`,
  );

  const reading = section(
    {
      id: id("reading"),
      heading: "2. The month, a cell for each day",
      level: 3,
    },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(dayPlates(null, BLANK_GHOSTS)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<p class="${styles.line}" id="${id("note")}">${noteLine(null, BLANK_GHOSTS, state.monthCode)}</p>${monthDial(
        id("dial"),
        null,
      )}<div id="${id("links")}">${linksOf(null)}</div>`,
      { gate: "frame" },
    ),
  );

  const calls = callsSection(id, styles.slot, MAX_CALL_LINES);

  return widget(
    { name: WIDGET_NAME, label: "Waxing and Waning Dates", scope: idPrefix },
    html`${inputs}${reading}${calls}`,
  );
}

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

  const reader = calendricalReader("burmese", lib.adapters.burmese, lib.plain);
  const ghosts = plateGhosts(lib);
  setHtml(el("plates"), signalPlates(dayPlates(null, ghosts)));

  let state: FortnightState = presetState(FORTNIGHT_PRESETS[0]!);
  let lastFacts: FortnightFacts | null = null;
  /** The month codes of the last year the library placed months in; a year it does not read keeps them. */
  let codes: readonly string[] = [];
  let codesOf: number | null = null;

  /** Offers the months of the year in the state, when the library reads that year. */
  function refreshMonths(): void {
    const year = yearNumber(state.year);
    if (Number.isInteger(year) && year !== codesOf) {
      const months = reader.months(year, []);
      if (months.length > 0) {
        codes = months.map((m) => m.code);
        codesOf = year;
      }
    }
    setHtml(
      monthEl,
      selectOptions(monthCodeOptions(codes, state.monthCode), state.monthCode),
    );
  }

  const yearInput = wireYearControl(
    widgetEl,
    el,
    signal,
    (year) => {
      state.year = year;
      refreshMonths();
      draw();
    },
    {
      bounds: yearBoundsAround(
        BURMESE_RANGE,
        yearNumber(state.year) || FIRST_BOUNDS.min,
      ),
    },
  );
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
    setHtml(el("sentence"), srOnly(sentenceOf(facts)));
  }

  function apply(next: FortnightState): void {
    state = next;
    yearInput.set(state.year);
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
