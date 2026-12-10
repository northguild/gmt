/**
 * The Lunar New Year Finder (CORE-117), mountable on its tool page and in the chat rail.
 *
 * The reader picks a year (typed, or dragged on a slider over a century) and the strip's
 * calendar. Three plates read GMT's Chinese New Year, its Seollal and the year's leap month,
 * and a strip lists the months of the chosen calendar's year. A second card sets the browser's
 * own Temporal beside GMT, and a third checks every year of the slider against it. Every date
 * on screen is a library call; the widget computes no date (`lunar-new-year-finder.ts` builds
 * the model).
 *
 * Built on the component kit: `renderLunarNewYearFinderTemplate` writes the markup from builders
 * only, with ids from `idScope(idPrefix)`, and `mount` finds its parts by those ids and
 * delegates every listener on the widget with the mount's `signal`. Dragging the slider redraws
 * in place and nothing changes size: the strip always has 13 rows, and each date and word
 * reserves its widest text.
 */
import { defineElements } from "~/widgets/define";
import {
  button,
  card,
  disclosure,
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
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import {
  wireYearControl,
  yearControl,
} from "~/widgets/families/yearly/year-control";
import { grow } from "~/widgets/primitives/grow/grow";
import { preset, type GmtPreset } from "~/widgets/primitives/preset/preset";
import { chips, type GmtChips } from "~/widgets/primitives/chips/chips";
import styles from "~/widgets/tools/lunar-new-year-finder.module.css";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { loadCalendarLib, type CalendarLib } from "./calendar-lib";
import {
  CALENDAR_NAMES,
  CALENDARS,
  CUSTOM_PRESET_ID,
  LUNAR_PRESETS,
  NO_NATIVE_TEXT,
  buildModel,
  callsSizerText,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type LunarModel,
  type LunarNewYearArgs,
  type LunarState,
  type NativeRow,
} from "./lunar-new-year-finder";
import {
  NO_LEAP_TEXT,
  SCAN_IDLE_TEXT,
  differencesText,
  progressText,
  scanRange,
  scanRangeOf,
  type ScanResult,
} from "./lunar-new-year-finder-scan";
import { nativeTemporal, type NativeTemporal } from "./native-temporal";
import { onceDestroy, WidgetLoadError, type MountFn } from "./widget-mount";

export type { LunarNewYearArgs } from "./lunar-new-year-finder";

import {
  platesOf,
  stripOf,
  nativeTableOf,
  scanTableOf,
  FULL,
  progressOf,
  differencesOf,
} from "./lunar-new-year-finder-tables";

const WIDGET_NAME = "lunar-new-year-finder";

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

const SIZER_LINES = callsSizerText().split("\n").length;

function callsOf(text: string): SafeHtml {
  return callsFrame(text, SIZER_LINES);
}

const PRESET_OPTIONS = [
  { value: CUSTOM_PRESET_ID, label: "Custom", description: "" },
  ...LUNAR_PRESETS.map(({ id: value, label, description }) => ({
    value,
    label,
    description,
  })),
];

function checkLabel(range: { min: number; max: number }): string {
  return `Check every year from ${range.min} to ${range.max}`;
}

function blankModel(): LunarModel {
  const idle: NativeRow = { kind: "idle", iso: null };
  const none = { iso: null, weekday: null };
  return {
    years: { chinese: none, dangi: none },
    months: [],
    leap: null,
    native: { chinese: idle, dangi: idle },
    calls: [],
  };
}

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows
 * the first preset. The tables are drawn blank here, without the library; `mount` draws every
 * result.
 */
export function renderLunarNewYearFinderTemplate(
  idPrefix: string,
  args: LunarNewYearArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = isSeeded(args)
    ? readArgs(args)
    : presetState(LUNAR_PRESETS[0]!);
  const blank = blankModel();

  const inputs = section(
    { id: id("input"), heading: "1. A year and a calendar", level: 3 },
    html`<div class="${styles.controls}"><div class="${styles.wide}">${preset({
      id: id("preset"),
      label: "Preset",
      value: matchPreset(state),
      options: PRESET_OPTIONS,
    })}</div>${yearControl({
      id,
      label: "Year",
      sliderLabel: "Year slider",
      year: state.year,
    })}<div class="${styles.wide}">${chips({
      legend: "Months strip calendar",
      kind: "radio",
      name: id("calendar"),
      items: CALENDARS.map((c) => ({
        value: c,
        label: CALENDAR_NAMES[c],
        checked: state.calendar === c,
      })),
    })}</div></div>${holidayFrame(
      html`<div class="${styles.plates}" aria-hidden="true">${grow(
        html`<div class="${styles.slot}" id="${id("plates")}">${signalPlates(platesOf(blank))}</div>`,
      )}</div
        ><p role="status" aria-label="Summary" id="${id("sentence")}">${srOnly("")}</p
        ><div class="${styles.rows}" id="${id("strip")}">${stripOf([])}</div>`,
      { gate: "frame" },
    )}`,
  );

  const nativeCard = section(
    { id: id("native"), heading: "2. This browser's Temporal", level: 3 },
    card(
      html`<div class="${styles.rows}" id="${id("native-rows")}">${nativeTableOf(blank.native)}</div>`,
    ),
  );

  const range = scanRangeOf();
  const checkCard = section(
    { id: id("check"), heading: "3. Every year at once", level: 3 },
    grow(
      card(
        html`<p id="${id("check-note")}" hidden></p>${button({
          id: id("check-button"),
          label: checkLabel(range),
          describedBy: id("check-note"),
        })}<div id="${id("progress")}">${progressOf(SCAN_IDLE_TEXT, "note")}</div
        ><div class="${styles.rows}" id="${id("scan-rows")}">${scanTableOf(null)}</div
        ><div id="${id("differences")}">${differencesOf(differencesText(FULL), "ok")}</div>`,
      ),
    ),
  );

  const calls = section(
    { id: id("calls"), heading: "4. The calls", level: 3 },
    disclosure({
      id: id("calls-toggle"),
      label: "Every call behind the plates, the strip and the browser's date",
      flow: true,
      children: grow(
        html`<div class="${styles.slot}" id="${id("calls-slot")}">${callsOf(callsSizerText())}</div>`,
      ),
    }),
  );

  return widget(
    { name: WIDGET_NAME, label: "Lunar New Year Finder", scope: idPrefix },
    html`${inputs}${nativeCard}${checkCard}${calls}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

interface Controller {
  readState(): LunarState;
  apply(state: LunarState): void;
}

function sentenceOf(model: LunarModel, state: LunarState): string {
  const c = model.years.chinese;
  const d = model.years.dangi;
  if (c.iso === null && d.iso === null) {
    return `${state.year}: NO SIGNAL, no year was placed.`;
  }
  const word = (
    name: string,
    y: { iso: string | null; weekday: string | null },
  ): string =>
    y.iso === null
      ? `${name}: NO SIGNAL`
      : `${name}: ${y.iso}${y.weekday ? `, ${y.weekday}` : ""}`;
  return `${word("Chinese New Year", c)}. ${word("Seollal", d)}. Leap month: ${model.leap ?? NO_LEAP_TEXT}.`;
}

function setupWidget(
  root: HTMLElement,
  lib: CalendarLib,
  native: NativeTemporal | null,
  signal: AbortSignal,
): Controller {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const chipsEl = widgetEl.querySelector<GmtChips>("gmt-chips")!;
  const checkEl = el<HTMLButtonElement>("check-button");
  const range = scanRangeOf();

  let state: LunarState = presetState(LUNAR_PRESETS[0]!);
  let scanning: AbortController | null = null;

  const yearInput = wireYearControl(widgetEl, el, signal, (year) => {
    state.year = year;
    cancelScan();
    draw();
  });
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  const note =
    native === null
      ? NO_NATIVE_TEXT
      : `Runs the same four calls for each year and compares the dates with GMT's.`;
  el("check-note").textContent = note;
  checkEl.disabled = native === null;
  checkEl.textContent = checkLabel(range);

  function cancelScan(): void {
    scanning?.abort();
  }

  function paintScan(result: ScanResult | null, text: string): void {
    setHtml(el("scan-rows"), scanTableOf(result));
    setHtml(el("progress"), progressOf(text, "note"));
    setHtml(
      el("differences"),
      differencesOf(
        result === null ? differencesText(FULL) : differencesText(result),
        result !== null && result.differences.length > 0 ? "note" : "ok",
      ),
    );
  }

  function syncControls(): void {
    yearInput.set(state.year);
    chipsEl.value = state.calendar;
  }

  function draw(): void {
    presetEl.value = matchPreset(state);
    const model = buildModel(lib, native, state);
    setHtml(el("plates"), signalPlates(platesOf(model)));
    setHtml(el("strip"), stripOf(model.months));
    setHtml(el("native-rows"), nativeTableOf(model.native));
    setHtml(el("sentence"), srOnly(sentenceOf(model, state)));
    setHtml(el("calls-slot"), callsOf(model.calls.join("\n")));
  }

  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const chosen = LUNAR_PRESETS.find((p) => p.id === presetEl.value);
        if (chosen) apply(presetState(chosen));
      } else if (e.target === chipsEl) {
        const next = chipsEl.value;
        if (next === "chinese" || next === "dangi") {
          state.calendar = next;
          cancelScan();
          draw();
        }
      }
    },
    { signal },
  );

  widgetEl.addEventListener(
    "click",
    (e) => {
      if (e.target !== checkEl && !checkEl.contains(e.target as Node)) return;
      if (native === null) return;
      void runScan(native);
    },
    { signal },
  );

  async function runScan(nat: NativeTemporal): Promise<void> {
    cancelScan();
    const mine = new AbortController();
    scanning = mine;
    signal.addEventListener("abort", () => mine.abort(), {
      once: true,
      signal: mine.signal,
    });
    const result = await scanRange(lib, nat, range, {
      signal: mine.signal,
      onProgress: (r) => {
        if (scanning === mine && !mine.signal.aborted) {
          paintScan(r, progressText(r));
        }
      },
    });
    if (scanning === mine) scanning = null;
    if (signal.aborted) return;
    paintScan(result, progressText(result));
  }

  function apply(next: LunarState): void {
    state = next;
    cancelScan();
    syncControls();
    draw();
  }

  paintScan(null, SCAN_IDLE_TEXT);
  apply(state);

  return { readState: () => state, apply };
}

export const mountLunarNewYearFinder: MountFn<LunarNewYearArgs> = async (
  root,
  args,
  signal,
) => {
  defineElements();
  let lib: CalendarLib;
  try {
    lib = await loadCalendarLib();
  } catch (cause) {
    // Loud, not inert: the host decides what to show (see `WidgetLoadError`).
    throw cause instanceof WidgetLoadError ? cause : new WidgetLoadError(cause);
  }
  if (signal.aborted) return onceDestroy(() => {});

  const controller = setupWidget(root, lib, nativeTemporal(), signal);
  if (isSeeded(args)) controller.apply(readArgs(args));

  return onceDestroy(
    () => {},
    () => permalinkOf(controller.readState()),
  );
};
