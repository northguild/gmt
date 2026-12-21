/**
 * The Nineteen-Day Year, mountable on its tool page and in the chat rail.
 *
 * The reader picks a Badíʿ year and a day of that year. The tool draws the year as one row for
 * each month code, marks the chosen day, the first day and the two holy days, and writes the day
 * as a Badíʿ date and an ISO date. Every code, length and date is a library call; the widget
 * computes none (`nineteen-day-year-read.ts` reads them, `-view.ts` writes them).
 *
 * `renderNineteenDayYearTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`. The year's rows are read once per year for the life of the
 * mount, so a day that moves inside a year reads no row again.
 */
import { BAHAI_PUBLISHED, BAHAI_RANGE } from "~/data/bahai-calendar";
import {
  field,
  findWidget,
  html,
  idScope,
  section,
  setHtml,
  srOnly,
  widget,
  wireDisclosure,
  type SafeHtml,
} from "~/widgets/builders";
import { numberInput } from "~/widgets/families/timescale/number-input";
import { range, type GmtRange } from "~/widgets/primitives/range/range";
import {
  paintDayGrid,
  thinDayNumbers,
} from "~/widgets/families/calendrical/day-grid";
import {
  paintPublishedNote,
  publishedNote,
} from "~/widgets/families/calendrical/published-note";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import {
  paintSignalPlates,
  signalPlates,
} from "~/widgets/families/holiday/signal-plates";
import {
  localeChoices,
  localeField,
  presetChoices,
  syncLocale,
} from "~/widgets/families/yearly/calendar-fields";
import {
  callsFrame,
  callsSection,
} from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import styles from "~/widgets/tools/nineteen-day-year.module.css";
import { BAHAI_YEAR_BOUNDS, bahaiYearCells } from "./bahai-controls";
import { loadBahaiLib, type BahaiLib } from "./bahai-lib";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { printCalls } from "./calendrical-text";
import { localeList } from "./curated-timezones";
import {
  CUSTOM_PRESET_ID,
  PRESET_LOCALES,
  ROW_STEP,
  YEAR_PRESETS,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type NineteenDayYearArgs,
  type YearState,
} from "./nineteen-day-year";
import {
  MAX_CALL_LINES,
  callsOf,
  dayFitting,
  dayOfCell,
  readingOf,
  todayState,
  yearReader,
  type Reading,
} from "./nineteen-day-year-read";
import {
  BLANK_GHOSTS,
  dayPlates,
  dayValueText,
  gridLabel,
  gridRows,
  linksOf,
  plateGhosts,
  sentenceOf,
  sunsetLine,
  yearGrid,
} from "./nineteen-day-year-view";
import type { MountFn } from "./widget-mount";
import { yearNumber } from "./year-input";

export type { NineteenDayYearArgs } from "./nineteen-day-year";

const WIDGET_NAME = "nineteen-day-year";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, YEAR_PRESETS);

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows
 * the first preset. The plates and the grid are drawn with no reading here, without the library;
 * `mount` draws every result.
 */
export function renderNineteenDayYearTemplate(
  idPrefix: string,
  args: NineteenDayYearArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const yearLength = BAHAI_RANGE.longestMonth * BAHAI_RANGE.rows;

  const inputs = section(
    { id: id("input"), heading: "1. A year and a day", level: 3 },
    html`<div class="${styles.controls}">${bahaiYearCells({
      id,
      cellClass: styles.wide,
      preset: matchPreset(state),
      options: PRESET_OPTIONS,
      year: state.year,
    })}${field({
      id: id("day"),
      label: "Day of the year",
      control: ({ id: cid }) =>
        numberInput({
          id: cid,
          value: state.day,
          min: 1,
          max: yearLength,
          step: 1,
        }),
    })}<div class="${styles.wide}">${range({
      id: id("day-slider"),
      label: "Day slider",
      min: 1,
      max: yearLength,
      step: 1,
      value: Math.min(Math.max(1, Number(state.day) || 1), yearLength),
      valueText: `Day ${state.day}`,
      ends: ["1", String(yearLength)],
    })}</div>${localeField({
      id,
      value: state.locale,
      options: localeChoices(localeList(state.locale, PRESET_LOCALES)),
    })}</div>`,
  );

  const reading = section(
    {
      id: id("reading"),
      heading: "2. The year, one row for each month code",
      level: 3,
    },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(dayPlates(null, BLANK_GHOSTS)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}${publishedNote({
        part: id("note"),
        limit: BAHAI_PUBLISHED,
        year: null,
      })}<p class="${styles.sunset}" id="${id("sunset")}">${sunsetLine(null)}</p>${yearGrid(
        id("grid"),
        null,
      )}<div id="${id("links")}">${linksOf(null, state.locale)}</div>`,
      { gate: "frame" },
    ),
  );

  const calls = callsSection(id, styles.slot, MAX_CALL_LINES);

  return widget(
    { name: WIDGET_NAME, label: "Nineteen-Day Year", scope: idPrefix },
    html`${inputs}${reading}${calls}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function setupWidget(
  root: HTMLElement,
  lib: BahaiLib,
  signal: AbortSignal,
): CalendarToolController<YearState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const localeEl = el<HTMLSelectElement>("locale");
  const daySlider = el("day-slider").closest<GmtRange>("gmt-range")!;
  const sliderInput = el<HTMLInputElement>("day-slider");
  const dayInput = el<HTMLInputElement>("day");
  const gridEl = el("grid");
  const noteEl = el("note");

  let lastReading: Reading | null = null;
  const readYear = yearReader(lib);
  const ghosts = plateGhosts(lib);
  setHtml(el("plates"), signalPlates(dayPlates(null, ghosts)));

  let state: YearState =
    todayState(lib, PRESET_LOCALES[0]!) ?? presetState(YEAR_PRESETS[0]!);

  // Whether the last year change moved the day to the new year's last day.
  let moved = false;
  const yearInput = wireYearControl(
    widgetEl,
    el,
    signal,
    (year) => {
      state.year = year;
      const read = readYear(yearNumber(year));
      const before = state.day;
      if (lastReading?.kind === "ok" && read.kind === "year") {
        state.day = dayFitting(read, state.day);
      }
      moved = state.day !== before;
      draw();
    },
    { bounds: BAHAI_YEAR_BOUNDS },
  );
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  const thin = (): void => void thinDayNumbers(widgetEl);
  const resizing = new ResizeObserver(thin);
  resizing.observe(gridEl);
  signal.addEventListener("abort", () => resizing.disconnect(), { once: true });

  function draw(): void {
    presetEl.value = matchPreset(state);
    const reading = readingOf(lib, readYear, state);
    if (reading.kind === "ok") {
      daySlider.max = reading.facts.days;
      daySlider.ends = ["1", String(reading.facts.days)];
      daySlider.value = reading.day.dayOfYear;
      dayInput.max = String(reading.facts.days);
    }
    if (dayInput.value !== state.day) dayInput.value = state.day;
    daySlider.formatValue = (n) => `Day ${n}`;
    sliderInput.setAttribute(
      "aria-valuetext",
      dayValueText(reading, state.day, moved),
    );
    moved = false;
    paintSignalPlates(el("plates"), dayPlates(reading, ghosts));
    paintPublishedNote(
      noteEl,
      BAHAI_PUBLISHED,
      reading.kind === "ok" ? reading.facts.year : null,
    );
    setHtml(el("sunset"), sunsetLine(reading));
    paintDayGrid(gridEl, {
      label: gridLabel(reading),
      rows: gridRows(reading),
    });
    thin();
    setHtml(el("links"), linksOf(reading, state.locale));
    setHtml(el("sentence"), srOnly(sentenceOf(reading)));
    setHtml(
      el("calls-slot"),
      callsFrame(printCalls(callsOf(reading)), MAX_CALL_LINES),
    );
    lastReading = reading;
  }

  function apply(next: YearState): void {
    state = next;
    yearInput.set(state.year);
    dayInput.value = state.day;
    syncLocale(
      localeEl,
      localeList(state.locale, PRESET_LOCALES),
      state.locale,
    );
    draw();
  }

  // Page Up and Page Down move a whole row of days; the arrows, Home and End are the input's own.
  widgetEl.addEventListener(
    "keydown",
    (e) => {
      if (e.target !== sliderInput) return;
      if (e.key !== "PageUp" && e.key !== "PageDown") return;
      e.preventDefault();
      if (lastReading?.kind !== "ok") return;
      const next =
        lastReading.day.dayOfYear + (e.key === "PageUp" ? ROW_STEP : -ROW_STEP);
      state.day = String(Math.min(lastReading.facts.days, Math.max(1, next)));
      draw();
    },
    { signal },
  );
  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === daySlider) {
        state.day = String(daySlider.value);
      } else if (e.target === dayInput) {
        state.day = dayInput.value;
      } else return;
      draw();
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const chosen = YEAR_PRESETS.find((p) => p.id === presetEl.value);
        if (chosen) apply({ ...presetState(chosen), locale: state.locale });
      } else if (e.target === localeEl) {
        state.locale = localeEl.value;
        draw();
      }
    },
    { signal },
  );
  // A press on a day of the grid moves the slider to it. The slider is the keyboard path.
  gridEl.addEventListener(
    "click",
    (e) => {
      if (lastReading?.kind !== "ok" || !(e.target instanceof Element)) return;
      const face = e.target.closest<HTMLElement>("[data-face]");
      const rowEl = e.target.closest<HTMLElement>("[data-row]");
      if (face === null || rowEl === null || face.hasAttribute("data-blank")) {
        return;
      }
      const rows = [...gridEl.querySelectorAll("[data-row]")];
      const row = rows.indexOf(rowEl);
      const column = [...rowEl.querySelectorAll("[data-face]")].indexOf(face);
      const day = dayOfCell(lastReading.facts.rows, row, column);
      if (day === null) return;
      state.day = String(day);
      draw();
    },
    { signal },
  );

  apply(state);

  return { readState: () => state, apply };
}

export const mountNineteenDayYear: MountFn<NineteenDayYearArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadBahaiLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
