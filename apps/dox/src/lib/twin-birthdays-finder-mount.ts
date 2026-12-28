/**
 * The Twin Birthdays Finder, mountable on its tool page and in the chat rail.
 *
 * The reader picks a Badíʿ year and a weekend. The tool draws that year and the four each side as
 * nine lanes on one axis, writes the Birth of the Báb and the Birth of Baháʼu'lláh as two plates,
 * and shows a work calendar closed on both days: the day before, the two days and the day after,
 * each open or closed in words. Every date, weekday, code and answer is a library call; the
 * widget computes none (`twin-birthdays-finder-read.ts` reads them, `-view.ts` writes them).
 *
 * `renderTwinBirthdaysFinderTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`. The years read are kept for the life of the mount, so a step of
 * the year slider reads one new lane.
 */
import { onwardLinks } from "./onward-links";
import { BAHAI_PUBLISHED, BAHAI_YEAR_BOUNDS } from "~/data/calendar-ranges";
import {
  field,
  findWidget,
  html,
  idScope,
  section,
  select,
  setHtml,
  srOnly,
  widget,
  wireDisclosure,
  type SafeHtml,
} from "~/widgets/builders";
import {
  paintPublishedNote,
  publishedNote,
} from "~/widgets/families/calendrical/published-note";
import { calendarYearCells } from "~/widgets/families/calendrical/year-cells";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import {
  paintSignalPlates,
  signalPlates,
} from "~/widgets/families/holiday/signal-plates";
import { handoffRow } from "~/widgets/families/ledger/handoff-link";
import {
  localeChoices,
  localeField,
  presetChoices,
  syncLocale,
} from "~/widgets/families/yearly/calendar-fields";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import styles from "~/widgets/tools/twin-birthdays-finder.module.css";
import { fieldOf, todaysFields } from "./calendrical-calls";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { printCalls } from "./calendrical-text";
import { localeList } from "./curated-timezones";
import {
  CUSTOM_PRESET_ID,
  PRESET_LOCALES,
  TWIN_PRESETS,
  WEEKEND_VALUES,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  weekendWords,
  type TwinBirthdaysFinderArgs,
  type TwinState,
} from "./twin-birthdays-finder";
import {
  MAX_CALL_LINES,
  callsOf,
  loadTwinLib,
  readingOf,
  type TwinFacts,
  type TwinLib,
} from "./twin-birthdays-finder-read";
import {
  BLANK_GHOSTS,
  builderHref,
  handoffHintHtml,
  isoYearSamples,
  isoYearText,
  laneRows,
  linksOf,
  plateGhosts,
  sentenceOf,
  sunsetLine,
  twinPlates,
  workRow,
  yearValueText,
} from "./twin-birthdays-finder-view";
import type { MountFn } from "./widget-mount";

export type { TwinBirthdaysFinderArgs } from "./twin-birthdays-finder";

const WIDGET_NAME = "twin-birthdays-finder";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, TWIN_PRESETS);
const WEEKEND_OPTIONS = WEEKEND_VALUES.map((value) => ({
  value,
  label: weekendWords(value),
}));

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

const isoYearReadout = (text: string): SafeHtml =>
  reservedText({
    text,
    state: text === isoYearSamples[1] ? "off" : "live",
    samples: isoYearSamples,
  });

const handoffSlot = (
  id: (name: string) => string,
  href: string | undefined,
): SafeHtml =>
  handoffRow({
    id: id("handoff"),
    label: "Open this calendar in the Holiday Rule Builder",
    href,
  });

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows
 * the first preset. The plates, the lanes and the work row are drawn with no reading here, without
 * the library; `mount` draws every result.
 */
export function renderTwinBirthdaysFinderTemplate(
  idPrefix: string,
  args: TwinBirthdaysFinderArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);

  const inputs = section(
    { id: id("input"), heading: "1. A year and a weekend", level: 3 },
    html`<div class="${styles.controls}">${calendarYearCells({
      id,
      label: "Baháʼí year (BE)",
      bounds: BAHAI_YEAR_BOUNDS,
      cellClass: styles.wide,
      preset: matchPreset(state),
      options: PRESET_OPTIONS,
      year: state.year,
    })}<div class="${styles.isoYear}"
      ><span class="${styles.caption}">ISO year of the two days</span
      ><span class="${styles.value}" id="${id("iso-year")}">${isoYearReadout(isoYearText(null))}</span
    ></div>${field({
      id: id("weekend"),
      label: "Weekend",
      control: ({ id: cid }) =>
        select({ id: cid, value: state.weekend, options: WEEKEND_OPTIONS }),
    })}${localeField({
      id,
      value: state.locale,
      options: localeChoices(localeList(state.locale, PRESET_LOCALES)),
    })}</div>`,
  );

  const reading = section(
    {
      id: id("reading"),
      heading:
        "2. The two days across nine years, and a work calendar closed on them",
      level: 3,
    },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(twinPlates(null, BLANK_GHOSTS)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}${publishedNote({
        part: id("note"),
        limit: BAHAI_PUBLISHED,
        year: null,
      })}<p class="${styles.sunset}" id="${id("sunset")}">${sunsetLine(null)}</p><div id="${id("lanes")}">${laneRows(null)}</div><div id="${id("work")}">${workRow(null)}</div><div id="${id("handoff-slot")}">${handoffSlot(id, undefined)}</div><div id="${id("links")}">${linksOf(null, state)}</div>`,
      { gate: "frame" },
    ),
  );

  const calls = toolFooter({
    id,
    slotClass: styles.slot,
    maxCallLines: MAX_CALL_LINES,
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    { name: WIDGET_NAME, label: "Twin Birthdays Finder", scope: idPrefix },
    html`${inputs}${reading}${calls}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function setupWidget(
  root: HTMLElement,
  lib: TwinLib,
  signal: AbortSignal,
): CalendarToolController<TwinState> {
  const { el: widgetEl, part: el, id } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const localeEl = el<HTMLSelectElement>("locale");
  const weekendEl = el<HTMLSelectElement>("weekend");
  const sliderInput = el<HTMLInputElement>("year-slider");
  const noteEl = el("note");

  const memo = new Map<number, TwinFacts>();
  const ghosts = plateGhosts(lib);
  setHtml(el("plates"), signalPlates(twinPlates(null, ghosts)));

  const today = todaysFields(lib.adapters.bahai);
  let state: TwinState = {
    ...presetState(TWIN_PRESETS[0]!),
    ...(today === null ? {} : { year: fieldOf(today, "year") }),
  };

  const yearInput = wireYearControl(
    widgetEl,
    el,
    signal,
    (year) => {
      state.year = year;
      draw();
    },
    { bounds: BAHAI_YEAR_BOUNDS },
  );
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  function draw(): void {
    presetEl.value = matchPreset(state);
    weekendEl.value = state.weekend;
    const reading = readingOf(lib, memo, state);
    sliderInput.setAttribute(
      "aria-valuetext",
      yearValueText(reading, state.year),
    );
    paintSignalPlates(el("plates"), twinPlates(reading, ghosts));
    paintPublishedNote(
      noteEl,
      BAHAI_PUBLISHED,
      reading.kind === "ok" ? reading.lane.year : null,
    );
    setHtml(el("iso-year"), isoYearReadout(isoYearText(reading)));
    setHtml(el("sunset"), sunsetLine(reading));
    setHtml(el("lanes"), laneRows(reading));
    setHtml(el("work"), workRow(reading));
    setHtml(el("handoff-slot"), handoffSlot(id, builderHref(reading, state)));
    setHtml(el("handoff-hint"), handoffHintHtml(reading));
    setHtml(el("links"), linksOf(reading, state));
    setHtml(el("sentence"), srOnly(sentenceOf(reading)));
    setHtml(
      el("calls-slot"),
      callsFrame(printCalls(callsOf(reading)), MAX_CALL_LINES),
    );
  }

  function apply(next: TwinState): void {
    state = next;
    yearInput.set(state.year);
    syncLocale(
      localeEl,
      localeList(state.locale, PRESET_LOCALES),
      state.locale,
    );
    draw();
  }

  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const chosen = TWIN_PRESETS.find((p) => p.id === presetEl.value);
        if (chosen) apply({ ...presetState(chosen), locale: state.locale });
      } else if (e.target === weekendEl) {
        state.weekend = weekendEl.value;
        draw();
      } else if (e.target === localeEl) {
        state.locale = localeEl.value;
        draw();
      }
    },
    { signal },
  );

  apply(state);

  return { readState: () => state, apply };
}

export const mountTwinBirthdaysFinder: MountFn<TwinBirthdaysFinderArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadTwinLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
